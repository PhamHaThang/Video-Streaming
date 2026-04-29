"""
Kafka consumer for collecting user interaction data.

Listens to:
  - watch.progress   → WatchProgressEvent  (Java camelCase JSON)
  - reaction.changed → ReactionChangedEvent
  - view.recorded    → ViewRecordedEvent

Buffers events and batch-inserts into PostgreSQL with upsert logic.
"""

import asyncio
import json
import logging

from aiokafka import AIOKafkaConsumer

logger = logging.getLogger(__name__)


class InteractionConsumer:
    """
    Consume user interaction events from Kafka.
    Buffer events and batch insert into the interaction database.
    """

    TOPICS = ("watch.progress", "reaction.changed", "view.recorded")
    BATCH_SIZE = 500
    FLUSH_INTERVAL_SECONDS = 10

    def __init__(self, bootstrap_servers: str, db_pool):
        self.bootstrap_servers = bootstrap_servers
        self.db_pool = db_pool
        self._consumer: AIOKafkaConsumer | None = None
        self._buffer: list[dict] = []
        self._running = False

    async def start(self):
        """Start consuming from Kafka topics."""
        self._consumer = AIOKafkaConsumer(
            *self.TOPICS,
            bootstrap_servers=self.bootstrap_servers,
            group_id="recommendation-service",
            value_deserializer=lambda m: json.loads(m.decode("utf-8")),
            auto_offset_reset="latest",
            enable_auto_commit=True,
        )
        await self._consumer.start()
        self._running = True
        logger.info("InteractionConsumer started, topics=%s", self.TOPICS)

        # Background flush timer
        flush_task = asyncio.create_task(self._periodic_flush())

        try:
            async for msg in self._consumer:
                if not self._running:
                    break
                try:
                    interaction = self._parse_event(msg)
                    if interaction:
                        self._buffer.append(interaction)

                        if len(self._buffer) >= self.BATCH_SIZE:
                            await self._flush()
                except Exception as e:
                    logger.error("Error parsing event from %s: %s", msg.topic, e)
        finally:
            flush_task.cancel()
            await self._flush()  # flush remaining
            logger.info("InteractionConsumer stopped")

    async def stop(self):
        """Gracefully shut down the consumer."""
        self._running = False
        if self._consumer:
            await self._consumer.stop()

    async def _periodic_flush(self):
        """Flush buffer periodically even if batch size not reached."""
        while self._running:
            await asyncio.sleep(self.FLUSH_INTERVAL_SECONDS)
            if self._buffer:
                await self._flush()

    def _parse_event(self, msg) -> dict | None:
        """
        Parse Kafka message into interaction dict.
        Java events use camelCase field names (userId, videoId, watchPercent).
        """
        data = msg.value
        topic = msg.topic

        if topic == "watch.progress":
            user_id = data.get("userId")
            video_id = data.get("videoId")
            if not user_id or not video_id:
                return None
            watch_percent = data.get("watchPercent", 0)
            weight = min(watch_percent / 50.0, 2.0)
            return {
                "user_id": str(user_id),
                "video_id": str(video_id),
                "weight": round(weight, 3),
                "event_type": "watch",
            }

        elif topic == "reaction.changed":
            user_id = data.get("userId")
            video_id = data.get("videoId")
            if not user_id or not video_id:
                return None
            reaction = data.get("reaction", "NONE")
            if reaction == "LIKE":
                weight = 1.5
            elif reaction == "DISLIKE":
                weight = -0.5
            else:
                weight = 0.0
            return {
                "user_id": str(user_id),
                "video_id": str(video_id),
                "weight": weight,
                "event_type": "reaction",
            }

        elif topic == "view.recorded":
            user_id = data.get("userId")
            video_id = data.get("videoId")
            if not video_id:
                return None
            if not user_id:
                return None  # skip anonymous views
            return {
                "user_id": str(user_id),
                "video_id": str(video_id),
                "weight": 1.0,
                "event_type": "view",
            }

        return None

    async def _flush(self):
        """Batch upsert interactions into PostgreSQL."""
        if not self._buffer:
            return

        batch = self._buffer.copy()
        self._buffer.clear()

        try:
            async with self.db_pool.acquire() as conn:
                await conn.executemany(
                    """
                    INSERT INTO user_interactions (user_id, video_id, weight, event_type, created_at)
                    VALUES ($1, $2, $3, $4, NOW())
                    ON CONFLICT (user_id, video_id) DO UPDATE SET
                        weight = GREATEST(user_interactions.weight, EXCLUDED.weight),
                        event_type = EXCLUDED.event_type,
                        updated_at = NOW()
                    """,
                    [(i["user_id"], i["video_id"], i["weight"], i["event_type"]) for i in batch],
                )
            logger.info("Flushed %d interactions to database", len(batch))
        except Exception as e:
            logger.error("Failed to flush interactions: %s", e)
            # Re-add to buffer for retry
            self._buffer.extend(batch)
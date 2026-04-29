"""
Redis Cache Service for recommendation results.

Caches user recommendations and similar-video lookups to avoid
expensive model inference on every request.
"""

import json
import logging
from typing import Optional

import redis.asyncio as redis

from app.config import get_settings

logger = logging.getLogger(__name__)


class CacheService:
    """Async Redis cache for recommendation results."""

    PREFIX = "rec:"

    def __init__(self):
        self.settings = get_settings()
        self._redis: Optional[redis.Redis] = None

    async def connect(self):
        self._redis = redis.from_url(
            self.settings.redis_url,
            decode_responses=True,
        )
        logger.info("CacheService connected to Redis")

    async def close(self):
        if self._redis:
            await self._redis.close()

    async def get_user_recommendations(self, user_id: str) -> Optional[list[dict]]:
        """Get cached recommendations for a user."""
        if not self._redis:
            return None
        try:
            key = f"{self.PREFIX}user:{user_id}"
            data = await self._redis.get(key)
            return json.loads(data) if data else None
        except Exception as e:
            logger.warning("Cache GET failed for user %s: %s", user_id, e)
            return None

    async def set_user_recommendations(self, user_id: str, recommendations: list[dict]):
        """Cache recommendations for a user."""
        if not self._redis:
            return
        try:
            key = f"{self.PREFIX}user:{user_id}"
            await self._redis.set(
                key,
                json.dumps(recommendations),
                ex=self.settings.REDIS_RECOMMENDATION_TTL,
            )
        except Exception as e:
            logger.warning("Cache SET failed for user %s: %s", user_id, e)

    async def get_similar_videos(self, video_id: str) -> Optional[list[dict]]:
        """Get cached similar videos."""
        if not self._redis:
            return None
        try:
            key = f"{self.PREFIX}similar:{video_id}"
            data = await self._redis.get(key)
            return json.loads(data) if data else None
        except Exception as e:
            logger.warning("Cache GET failed for video %s: %s", video_id, e)
            return None

    async def set_similar_videos(self, video_id: str, similar: list[dict]):
        """Cache similar videos."""
        if not self._redis:
            return
        try:
            key = f"{self.PREFIX}similar:{video_id}"
            await self._redis.set(
                key,
                json.dumps(similar),
                ex=self.settings.REDIS_RECOMMENDATION_TTL,
            )
        except Exception as e:
            logger.warning("Cache SET failed for video %s: %s", video_id, e)

    async def invalidate_user(self, user_id: str):
        """Invalidate cache when user has new interactions."""
        if not self._redis:
            return
        try:
            key = f"{self.PREFIX}user:{user_id}"
            await self._redis.delete(key)
        except Exception as e:
            logger.warning("Cache invalidate failed for user %s: %s", user_id, e)

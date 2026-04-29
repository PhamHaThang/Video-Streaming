"""
FastAPI application entry point for the Recommendation Service.

Lifecycle:
  1. Startup  → PostgreSQL pool, Redis cache, Kafka consumer, model training
  2. Runtime  → Serve recommendations via REST API
  3. Shutdown → Cancel background tasks, close connections
"""

import asyncio
import logging

import asyncpg
from contextlib import asynccontextmanager
from fastapi import FastAPI

from app.config import get_settings
from app.api.routes import router, set_recommendation_service
from app.services.cache_service import CacheService
from app.services.recommendation_service import RecommendationService
from app.consumers.interaction_consumer import InteractionConsumer

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(name)s] %(levelname)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage startup and shutdown lifecycle."""
    settings = get_settings()

    # ── 1. Database pool ──
    logger.info("Connecting to PostgreSQL at %s:%s/%s", settings.POSTGRES_HOST, settings.POSTGRES_PORT, settings.POSTGRES_DB)
    db_pool = await asyncpg.create_pool(
        host=settings.POSTGRES_HOST,
        port=settings.POSTGRES_PORT,
        database=settings.POSTGRES_DB,
        user=settings.POSTGRES_USER,
        password=settings.POSTGRES_PASSWORD,
        min_size=2,
        max_size=10,
    )

    # ── 2. Initialize schema ──
    await _init_schema(db_pool)

    # ── 3. Cache service ──
    cache = CacheService()
    await cache.connect()

    # ── 4. Recommendation service (trains models on startup) ──
    rec_service = RecommendationService(db_pool=db_pool, cache=cache)
    await rec_service.initialize()

    # Wire service into routes
    set_recommendation_service(rec_service)

    # ── 5. Kafka consumer ──
    consumer = InteractionConsumer(
        bootstrap_servers=settings.KAFKA_SERVERS,
        db_pool=db_pool,
    )
    consumer_task = asyncio.create_task(_start_consumer_safe(consumer))

    logger.info("Recommendation service is ready!")

    yield

    # ── Shutdown ──
    logger.info("Shutting down...")
    await rec_service.shutdown()
    consumer_task.cancel()
    try:
        await consumer_task
    except asyncio.CancelledError:
        pass
    await consumer.stop()
    await cache.close()
    await db_pool.close()
    logger.info("Shutdown complete.")


async def _start_consumer_safe(consumer: InteractionConsumer):
    """Start Kafka consumer with retry logic."""
    retries = 0
    max_retries = 10
    while retries < max_retries:
        try:
            await consumer.start()
        except asyncio.CancelledError:
            raise
        except Exception as e:
            retries += 1
            wait = min(30, 5 * retries)
            logger.warning("Kafka consumer failed (attempt %d/%d): %s — retrying in %ds", retries, max_retries, e, wait)
            await asyncio.sleep(wait)
    logger.error("Kafka consumer failed after %d retries, giving up", max_retries)


async def _init_schema(pool: asyncpg.Pool):
    """Create the user_interactions table if it doesn't exist."""
    async with pool.acquire() as conn:
        await conn.execute("""
            CREATE TABLE IF NOT EXISTS user_interactions (
                user_id    VARCHAR(64)  NOT NULL,
                video_id   VARCHAR(64)  NOT NULL,
                weight     REAL         NOT NULL DEFAULT 1.0,
                event_type VARCHAR(20)  NOT NULL DEFAULT 'view',
                created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
                PRIMARY KEY (user_id, video_id)
            );
        """)
        await conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_interactions_user
            ON user_interactions (user_id, created_at DESC);
        """)
        await conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_interactions_video
            ON user_interactions (video_id);
        """)
    logger.info("Database schema initialized")


# ── FastAPI Application ──
app = FastAPI(
    title="Recommendation Service",
    description="AI-Powered video recommendation engine using TF-IDF + ALS hybrid filtering",
    version="1.0.0",
    lifespan=lifespan,
)

app.include_router(router)


@app.get("/health")
async def health():
    """Health check endpoint for Docker / load balancer."""
    return {"status": "UP", "service": "recommendation-service"}

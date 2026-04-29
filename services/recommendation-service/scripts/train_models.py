"""
Standalone training script — can be run manually to pre-train models.
Models are saved to disk using joblib for fast loading on service startup.

Usage:
    python -m scripts.train_models
"""

import asyncio
import logging
import sys
from pathlib import Path

import asyncpg
import joblib
import pandas as pd

# Add project root to path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import get_settings
from app.recommenders.collaborative import CollaborativeFilteringRecommender
from app.recommenders.content_based import ContentBasedRecommender
from app.services.video_service import VideoService

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(name)s] %(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


async def train():
    settings = get_settings()
    model_dir = Path(settings.MODEL_DIR)
    model_dir.mkdir(parents=True, exist_ok=True)

    # ── 1. Fetch video metadata ──
    logger.info("Fetching video metadata...")
    video_service = VideoService()
    videos_df = await video_service.fetch_all_videos()
    logger.info("Got %d videos", len(videos_df))

    # ── 2. Train Content-Based model ──
    cb_model = ContentBasedRecommender(max_features=settings.TFIDF_MAX_FEATURES)
    if not videos_df.empty:
        cb_model.fit(videos_df)
        joblib.dump(cb_model, model_dir / "content_based.joblib")
        logger.info("Content-Based model saved")

    # ── 3. Load interactions from DB ──
    logger.info("Loading interactions from PostgreSQL...")
    pool = await asyncpg.create_pool(settings.database_url, min_size=1, max_size=3)
    try:
        async with pool.acquire() as conn:
            rows = await conn.fetch("""
                SELECT user_id, video_id, weight
                FROM user_interactions
                WHERE weight > 0
                ORDER BY created_at DESC
                LIMIT 500000
            """)
    finally:
        await pool.close()

    if rows:
        interactions_df = pd.DataFrame(
            [{"user_id": str(r["user_id"]), "video_id": str(r["video_id"]), "weight": float(r["weight"])} for r in rows]
        )
        logger.info("Got %d interactions", len(interactions_df))

        # ── 4. Train Collaborative Filtering model ──
        cf_model = CollaborativeFilteringRecommender(
            factors=settings.ALS_FACTORS,
            iterations=settings.ALS_ITERATIONS,
            regularization=settings.ALS_REGULARIZATION,
        )
        cf_model.fit(interactions_df)
        joblib.dump(cf_model, model_dir / "collaborative.joblib")
        logger.info("Collaborative Filtering model saved")
    else:
        logger.warning("No interactions found, skipping CF training")

    logger.info("Training complete! Models saved to %s", model_dir)


if __name__ == "__main__":
    asyncio.run(train())

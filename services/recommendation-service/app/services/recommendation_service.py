"""
Recommendation Service — orchestrates the full recommendation pipeline.

Responsibilities:
  - Load interaction data from PostgreSQL
  - Fetch video metadata from video-service
  - Train CB and CF models
  - Serve recommendations via the HybridRecommender
  - Periodic model retraining in the background
"""

import asyncio
import logging
from typing import Optional

import asyncpg
import pandas as pd

from app.config import get_settings
from app.recommenders.collaborative import CollaborativeFilteringRecommender
from app.recommenders.content_based import ContentBasedRecommender
from app.recommenders.hybrid import HybridRecommender
from app.services.cache_service import CacheService
from app.services.video_service import VideoService

logger = logging.getLogger(__name__)


class RecommendationService:
    """
    Core service that manages model lifecycle and serves recommendations.
    """

    def __init__(self, db_pool: asyncpg.Pool, cache: CacheService):
        self.settings = get_settings()
        self.db_pool = db_pool
        self.cache = cache
        self.video_service = VideoService()

        # Models
        self.cb_model = ContentBasedRecommender(max_features=self.settings.TFIDF_MAX_FEATURES)
        self.cf_model = CollaborativeFilteringRecommender(
            factors=self.settings.ALS_FACTORS,
            iterations=self.settings.ALS_ITERATIONS,
            regularization=self.settings.ALS_REGULARIZATION,
        )
        self.hybrid = HybridRecommender(
            cf_model=self.cf_model,
            cb_model=self.cb_model,
            min_interactions_for_cf=self.settings.MIN_INTERACTIONS_FOR_CF,
        )
        self._retrain_task: asyncio.Task | None = None

    async def initialize(self):
        """Train models on startup."""
        await self._train_models()
        # Start periodic retraining
        self._retrain_task = asyncio.create_task(self._periodic_retrain())

    async def shutdown(self):
        """Cancel background tasks."""
        if self._retrain_task:
            self._retrain_task.cancel()
            try:
                await self._retrain_task
            except asyncio.CancelledError:
                pass

    # ──────────────────────────────────────────
    # Model Training
    # ──────────────────────────────────────────

    async def _train_models(self):
        """Load data and train both CB and CF models."""
        logger.info("Starting model training...")

        # ── Fetch video metadata for Content-Based ──
        try:
            videos_df = await self.video_service.fetch_all_videos()
            if not videos_df.empty:
                self.cb_model.fit(videos_df)
        except Exception as e:
            logger.error("Failed to train Content-Based model: %s", e)

        # ── Load interactions for Collaborative Filtering ──
        try:
            interactions_df = await self._load_interactions()
            if not interactions_df.empty:
                self.cf_model.fit(interactions_df)
        except Exception as e:
            logger.error("Failed to train Collaborative Filtering model: %s", e)

        logger.info(
            "Model training complete. CB=%s, CF=%s",
            self.cb_model.is_fitted,
            self.cf_model.is_fitted,
        )

    async def _load_interactions(self) -> pd.DataFrame:
        """Load user interactions from PostgreSQL."""
        try:
            async with self.db_pool.acquire() as conn:
                rows = await conn.fetch("""
                    SELECT user_id, video_id, weight
                    FROM user_interactions
                    WHERE weight > 0
                    ORDER BY created_at DESC
                    LIMIT 500000
                """)
                if rows:
                    return pd.DataFrame(
                        [
                            {
                                "user_id": str(r["user_id"]),
                                "video_id": str(r["video_id"]),
                                "weight": float(r["weight"]),
                            }
                            for r in rows
                        ]
                    )
        except Exception as e:
            logger.error("Failed to load interactions: %s", e)
        return pd.DataFrame(columns=["user_id", "video_id", "weight"])

    async def _periodic_retrain(self):
        """Retrain models periodically."""
        interval = self.settings.MODEL_RETRAIN_INTERVAL_HOURS * 3600
        while True:
            await asyncio.sleep(interval)
            try:
                logger.info("Periodic model retraining triggered")
                await self._train_models()
            except asyncio.CancelledError:
                raise
            except Exception as e:
                logger.error("Periodic retraining failed: %s", e)

    # ──────────────────────────────────────────
    # Recommendations API
    # ──────────────────────────────────────────

    async def get_recommendations(
        self, user_id: str, top_k: int = 20, excluded_ids: Optional[list[str]] = None
    ) -> list[dict]:
        """Get personalized recommendations for a user."""
        # Check cache first
        cached = await self.cache.get_user_recommendations(user_id)
        if cached:
            if excluded_ids:
                exclude_set = set(excluded_ids)
                cached = [r for r in cached if r["video_id"] not in exclude_set]
            return cached[:top_k]

        # Get user's watch history
        watched = await self._get_user_watched(user_id)
        interaction_count = len(watched)

        # Generate recommendations
        results = self.hybrid.recommend(
            user_id=user_id,
            watched_video_ids=watched,
            top_k=top_k,
            interaction_count=interaction_count,
        )

        # Filter excluded
        if excluded_ids:
            exclude_set = set(excluded_ids)
            results = [r for r in results if r["video_id"] not in exclude_set]

        # If no personalized results, fall back to popular videos
        if not results:
            results = await self._get_popular_videos(top_k)

        # Cache results
        await self.cache.set_user_recommendations(user_id, results)
        return results[:top_k]

    async def get_similar_videos(self, video_id: str, top_k: int = 20) -> list[dict]:
        """Get videos similar to a given video."""
        cached = await self.cache.get_similar_videos(video_id)
        if cached:
            return cached[:top_k]

        results = self.hybrid.get_similar_videos(video_id, top_k=top_k)

        if results:
            await self.cache.set_similar_videos(video_id, results)
        return results

    async def get_trending_videos(self, top_k: int = 20) -> list[dict]:
        """Get trending videos based on recent interaction velocity."""
        cache_key = "trending"
        cached = await self.cache.get_similar_videos(cache_key)
        if cached:
            return cached[:top_k]

        try:
            async with self.db_pool.acquire() as conn:
                rows = await conn.fetch("""
                    SELECT video_id,
                           COUNT(*) AS interaction_count,
                           AVG(weight) AS avg_weight
                    FROM user_interactions
                    WHERE created_at > NOW() - INTERVAL '24 hours'
                      AND weight > 0
                    GROUP BY video_id
                    HAVING COUNT(*) >= 2
                    ORDER BY COUNT(*) DESC, AVG(weight) DESC
                    LIMIT $1
                """, top_k)

                results = [
                    {
                        "video_id": str(r["video_id"]),
                        "score": round(float(r["avg_weight"]) * min(float(r["interaction_count"]) / 10, 1.0), 4),
                        "reason": "trending",
                    }
                    for r in rows
                ]
        except Exception as e:
            logger.error("Failed to get trending videos: %s", e)
            results = []

        if not results:
            results = await self._get_popular_videos(top_k)

        await self.cache.set_similar_videos(cache_key, results)
        return results

    async def get_explore_feed(
        self,
        user_id: Optional[str] = None,
        top_k: int = 20,
        category: Optional[str] = None,
    ) -> list[dict]:
        """
        Explore / Discover feed — mix of popular, trending, and diverse content.
        Optionally personalized if user_id is provided.
        """
        # Mix trending + popular
        trending = await self.get_trending_videos(top_k=top_k)
        popular = await self._get_popular_videos(top_k=top_k)

        # Merge with deduplication
        seen = set()
        results = []

        # Alternate between trending and popular for diversity
        for items in [trending, popular]:
            for item in items:
                vid = item["video_id"]
                if vid not in seen:
                    seen.add(vid)
                    results.append(item)

        # If user is logged in, boost personalized items
        if user_id:
            try:
                personal = await self.get_recommendations(user_id=user_id, top_k=top_k // 2)
                for item in personal:
                    vid = item["video_id"]
                    if vid not in seen:
                        seen.add(vid)
                        item["reason"] = "explore_personalized"
                        results.insert(len(results) // 3, item)  # intersperse
            except Exception as e:
                logger.warning("Failed to personalize explore feed: %s", e)

        return results[:top_k]

    async def record_feedback(self, user_id: str, video_id: str, feedback_type: str):
        """Record user feedback (e.g. 'not_interested') to suppress future recommendations."""
        try:
            async with self.db_pool.acquire() as conn:
                if feedback_type == "not_interested":
                    # Set a negative weight to suppress this video
                    await conn.execute("""
                        INSERT INTO user_interactions (user_id, video_id, weight, event_type, created_at)
                        VALUES ($1, $2, -1.0, 'feedback', NOW())
                        ON CONFLICT (user_id, video_id) DO UPDATE SET
                            weight = -1.0,
                            event_type = 'feedback',
                            updated_at = NOW()
                    """, user_id, video_id)

            # Invalidate cache so next request reflects the feedback
            await self.cache.invalidate_user(user_id)
            logger.info("Recorded feedback '%s' for user=%s video=%s", feedback_type, user_id, video_id)
        except Exception as e:
            logger.error("Failed to record feedback: %s", e)

    # ──────────────────────────────────────────
    # Internal Helpers
    # ──────────────────────────────────────────

    async def _get_user_watched(self, user_id: str) -> list[str]:
        """Get list of video IDs the user has interacted with."""
        try:
            async with self.db_pool.acquire() as conn:
                rows = await conn.fetch("""
                    SELECT video_id FROM user_interactions
                    WHERE user_id = $1 AND weight > 0
                    ORDER BY created_at DESC
                    LIMIT 200
                """, user_id)
                return [str(r["video_id"]) for r in rows]
        except Exception as e:
            logger.error("Failed to get watched videos for user %s: %s", user_id, e)
            return []

    async def _get_popular_videos(self, top_k: int = 20) -> list[dict]:
        """Fallback: return most interacted videos."""
        try:
            async with self.db_pool.acquire() as conn:
                rows = await conn.fetch("""
                    SELECT video_id, COUNT(*) as cnt, AVG(weight) as avg_w
                    FROM user_interactions
                    WHERE weight > 0 AND created_at > NOW() - INTERVAL '7 days'
                    GROUP BY video_id
                    ORDER BY cnt DESC, avg_w DESC
                    LIMIT $1
                """, top_k)
                return [
                    {
                        "video_id": str(r["video_id"]),
                        "score": round(float(r["avg_w"]), 4),
                        "reason": "popular",
                    }
                    for r in rows
                ]
        except Exception as e:
            logger.error("Failed to get popular videos: %s", e)
            return []

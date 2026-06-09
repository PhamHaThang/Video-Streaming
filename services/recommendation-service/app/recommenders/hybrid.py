"""
Hybrid Recommender — merges Content-Based and Collaborative Filtering.

Strategy:
  - Cold-start users (< MIN_INTERACTIONS): 100% Content-Based + Popularity fallback
  - Warm users: Weighted blend of CF (60%) + CB (40%)
  - Deduplication + re-ranking by combined score
"""

import logging
from typing import Optional

from app.recommenders.collaborative import CollaborativeFilteringRecommender
from app.recommenders.content_based import ContentBasedRecommender

logger = logging.getLogger(__name__)


class HybridRecommender:
    """
    Adaptive Hybrid Recommender that blends CF and CB results.
    Dynamically adjusts weights based on user interaction count.
    """

    CF_WEIGHT = 0.6
    CB_WEIGHT = 0.4

    def __init__(
        self,
        cf_model: CollaborativeFilteringRecommender,
        cb_model: ContentBasedRecommender,
        min_interactions_for_cf: int = 5,
    ):
        self.cf = cf_model
        self.cb = cb_model
        self.min_interactions = min_interactions_for_cf

    def recommend(
        self,
        user_id: str,
        watched_video_ids: list[str],
        top_k: int = 20,
        interaction_count: Optional[int] = None,
    ) -> list[dict]:
        """
        Generate hybrid recommendations.

        Args:
            user_id: The user to recommend for.
            watched_video_ids: List of video IDs the user has watched.
            top_k: Number of recommendations to return.
            interaction_count: If provided, used to determine cold-start status.
        """
        count = interaction_count if interaction_count is not None else len(watched_video_ids)
        is_cold_start = count < self.min_interactions

        # ── Content-Based Recommendations ──
        cb_results = []
        if self.cb.is_fitted and watched_video_ids:
            cb_results = self.cb.get_user_recommendations(watched_video_ids, top_k=top_k * 2)

        # ── Collaborative Filtering ──
        cf_results = []
        if not is_cold_start and self.cf.is_fitted:
            cf_results = self.cf.recommend(user_id, top_k=top_k * 2)

        # ── Merge results ──
        if is_cold_start:
            # Cold-start: 100% content-based
            merged = {r["video_id"]: r["score"] for r in cb_results}
            reason_map = {r["video_id"]: "content_based" for r in cb_results}
        else:
            # Warm user: weighted blend
            merged: dict[str, float] = {}
            reason_map: dict[str, str] = {}

            for r in cf_results:
                vid = r["video_id"]
                merged[vid] = merged.get(vid, 0) + r["score"] * self.CF_WEIGHT
                reason_map[vid] = "collaborative"

            for r in cb_results:
                vid = r["video_id"]
                merged[vid] = merged.get(vid, 0) + r["score"] * self.CB_WEIGHT
                if vid in reason_map:
                    reason_map[vid] = "hybrid"
                else:
                    reason_map[vid] = "content_based"

        # ── Exclude already watched ──
        watched_set = set(watched_video_ids)
        for vid in watched_set:
            merged.pop(vid, None)

        # ── Sort by score and return top_k ──
        sorted_results = sorted(merged.items(), key=lambda x: x[1], reverse=True)[:top_k]

        return [
            {"video_id": vid, "score": round(score, 4), "reason": reason_map.get(vid, "hybrid")}
            for vid, score in sorted_results
        ]

    def get_similar_videos(self, video_id: str, top_k: int = 20) -> list[dict]:
        """
        Find similar videos using both CF item similarity and CB content similarity.
        """
        merged: dict[str, float] = {}
        reason_map: dict[str, str] = {}

        # CF-based similar items
        if self.cf.is_fitted:
            for r in self.cf.similar_items(video_id, top_k=top_k):
                vid = r["video_id"]
                merged[vid] = r["score"] * self.CF_WEIGHT
                reason_map[vid] = "collaborative_similar"

        # CB-based similar items
        if self.cb.is_fitted:
            for r in self.cb.get_similar_videos(video_id, top_k=top_k):
                vid = r["video_id"]
                merged[vid] = merged.get(vid, 0) + r["score"] * self.CB_WEIGHT
                if vid in reason_map:
                    reason_map[vid] = "hybrid_similar"
                else:
                    reason_map[vid] = "content_similar"

        # Exclude the original video itself
        merged.pop(video_id, None)

        sorted_results = sorted(merged.items(), key=lambda x: x[1], reverse=True)[:top_k]

        return [
            {"video_id": vid, "score": round(score, 4), "reason": reason_map.get(vid, "similar")}
            for vid, score in sorted_results
        ]

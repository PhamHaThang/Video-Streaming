"""
Collaborative Filtering using Implicit ALS (Alternating Least Squares).

Approach:
  1. Build a user-item interaction matrix from watch/reaction events.
  2. Train an ALS model on implicit feedback (confidence-weighted).
  3. Recommend items for a user based on learned latent factors.
  4. Find similar items based on learned item embeddings.

Implicit Feedback weighting:
  - Watch > 50% video  = strong positive  (weight: 2.0)
  - View recorded      = moderate positive (weight: 1.0)
  - Like               = positive          (weight: 1.5)
  - Watch 10-50%       = weak positive     (weight: 0.5)
  - Dislike            = negative          (weight: -0.5)
"""

import logging

import numpy as np
import pandas as pd
from implicit.als import AlternatingLeastSquares
from scipy.sparse import csr_matrix

logger = logging.getLogger(__name__)


class CollaborativeFilteringRecommender:
    """
    Collaborative Filtering Recommender using Implicit ALS.
    Builds user-item interaction matrix from watch history and reactions.
    """

    def __init__(self, factors: int = 128, iterations: int = 15, regularization: float = 0.01):
        self.model = AlternatingLeastSquares(
            factors=factors,
            iterations=iterations,
            regularization=regularization,
            random_state=42,
        )
        self.user_map: dict[str, int] = {}
        self.item_map: dict[str, int] = {}
        self.reverse_user_map: dict[int, str] = {}
        self.reverse_item_map: dict[int, str] = {}
        self.interaction_matrix: csr_matrix | None = None
        self._is_fitted = False

    @property
    def is_fitted(self) -> bool:
        return self._is_fitted

    def fit(self, interactions_df: pd.DataFrame):
        """
        Train ALS model from interaction data.

        Args:
            interactions_df: DataFrame with columns [user_id, video_id, weight]
                weight: confidence score (0.5 → 2.0)
        """
        if interactions_df.empty:
            logger.warning("CollaborativeFiltering: empty interactions, skipping fit")
            return

        # Filter out negative weights for ALS (implicit needs positive confidence)
        positive_df = interactions_df[interactions_df["weight"] > 0].copy()
        if positive_df.empty:
            logger.warning("CollaborativeFiltering: no positive interactions, skipping fit")
            return

        # Build mappings
        users = positive_df["user_id"].unique()
        items = positive_df["video_id"].unique()

        self.user_map = {uid: idx for idx, uid in enumerate(users)}
        self.item_map = {vid: idx for idx, vid in enumerate(items)}
        self.reverse_user_map = {idx: uid for uid, idx in self.user_map.items()}
        self.reverse_item_map = {idx: vid for vid, idx in self.item_map.items()}

        # Build sparse interaction matrix
        rows = positive_df["user_id"].map(self.user_map).values
        cols = positive_df["video_id"].map(self.item_map).values
        weights = positive_df["weight"].values.astype(np.float32)

        self.interaction_matrix = csr_matrix(
            (weights, (rows, cols)),
            shape=(len(users), len(items)),
        )

        # Train model
        self.model.fit(self.interaction_matrix)
        self._is_fitted = True
        logger.info("CollaborativeFiltering fitted: %d users, %d items", len(users), len(items))

    def recommend(self, user_id: str, top_k: int = 20) -> list[dict]:
        """Generate recommendations for a single user."""
        if not self._is_fitted or user_id not in self.user_map:
            return []

        user_idx = self.user_map[user_id]

        item_indices, scores = self.model.recommend(
            user_idx,
            self.interaction_matrix[user_idx],
            N=top_k,
            filter_already_liked_items=True,
        )

        return [
            {
                "video_id": self.reverse_item_map[idx],
                "score": float(score),
                "reason": "collaborative",
            }
            for idx, score in zip(item_indices, scores)
            if idx in self.reverse_item_map
        ]

    def similar_items(self, video_id: str, top_k: int = 20) -> list[dict]:
        """Find similar videos based on user interaction patterns."""
        if not self._is_fitted or video_id not in self.item_map:
            return []

        item_idx = self.item_map[video_id]
        # Request extra items to account for filtering
        item_indices, scores = self.model.similar_items(item_idx, N=top_k + 5)

        results = []
        for idx, score in zip(item_indices, scores):
            if idx not in self.reverse_item_map:
                continue
            vid = self.reverse_item_map[idx]
            # Exclude self and non-positive scores
            if vid == video_id or score <= 0.0:
                continue
            results.append({
                "video_id": vid,
                "score": float(score),
                "reason": "collaborative_similar",
            })
            if len(results) >= top_k:
                break
        return results
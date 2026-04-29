"""
Content-Based Filtering using TF-IDF Vectorization.

Approach:
  1. Build a "content profile" for each video by combining weighted text features.
  2. Fit a TF-IDF vectorizer on all video profiles.
  3. For a given user, compute a user profile (average TF-IDF of watched videos).
  4. Rank all videos by cosine similarity to the user profile.

Feature weights:
  - title:       3x (most important)
  - tags:        2x
  - category:    2x
  - description: 1x
"""

import logging

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.utils.text_preprocessing import preprocess

logger = logging.getLogger(__name__)


class ContentBasedRecommender:
    """
    Content-Based Filtering Recommender.
    Uses TF-IDF vectorization on video text features and
    cosine similarity to find similar videos.
    """

    def __init__(self, max_features: int = 10_000):
        self.tfidf = TfidfVectorizer(
            max_features=max_features,
            stop_words=None,  # we handle Vietnamese stopwords manually
            ngram_range=(1, 2),
            min_df=2,
            max_df=0.95,
            sublinear_tf=True,  # apply log normalization
        )
        self.tfidf_matrix = None
        self.video_ids: np.ndarray | None = None
        self._video_id_to_idx: dict[str, int] = {}
        self._is_fitted = False

    @property
    def is_fitted(self) -> bool:
        return self._is_fitted

    def fit(self, videos_df: pd.DataFrame):
        """
        Build TF-IDF matrix from video metadata.

        Args:
            videos_df: DataFrame with columns [video_id, title, description, tags, category]
        """
        if videos_df.empty:
            logger.warning("ContentBased: empty videos_df, skipping fit")
            return

        # Combine text features with weighting via repetition
        combined = (
            (videos_df["title"].fillna("") + " ") * 3
            + (videos_df["tags"].fillna("") + " ") * 2
            + (videos_df["category"].fillna("") + " ") * 2
            + videos_df["description"].fillna("")
        )

        # Apply Vietnamese text preprocessing (normalize + remove stopwords)
        combined = combined.apply(preprocess)

        self.tfidf_matrix = self.tfidf.fit_transform(combined)
        self.video_ids = videos_df["video_id"].astype(str).values
        self._video_id_to_idx = {vid: idx for idx, vid in enumerate(self.video_ids)}
        self._is_fitted = True
        logger.info("ContentBased fitted: %d videos, %d features", len(self.video_ids), self.tfidf_matrix.shape[1])

    def get_similar_videos(self, video_id: str, top_k: int = 20) -> list[dict]:
        """Find videos similar to a given video based on content."""
        if not self._is_fitted or video_id not in self._video_id_to_idx:
            return []

        idx = self._video_id_to_idx[video_id]
        sim_scores = cosine_similarity(self.tfidf_matrix[idx], self.tfidf_matrix).flatten()
        sim_scores[idx] = 0  # exclude self

        top_indices = np.argsort(sim_scores)[::-1][:top_k]

        return [
            {"video_id": self.video_ids[i], "score": float(sim_scores[i]), "reason": "content_similar"}
            for i in top_indices
            if sim_scores[i] > 0.01
        ]

    def get_user_recommendations(self, watched_video_ids: list[str], top_k: int = 20) -> list[dict]:
        """
        Recommend videos for a user based on watch history.
        User profile = weighted average TF-IDF vector of watched videos.
        """
        if not self._is_fitted:
            return []

        indices = [self._video_id_to_idx[vid] for vid in watched_video_ids if vid in self._video_id_to_idx]

        if not indices:
            return []

        # User profile = mean of watched videos' TF-IDF vectors
        user_profile = self.tfidf_matrix[indices].mean(axis=0)
        user_profile = np.asarray(user_profile)

        sim_scores = cosine_similarity(user_profile, self.tfidf_matrix).flatten()

        # Exclude already watched
        for idx in indices:
            sim_scores[idx] = 0

        top_indices = np.argsort(sim_scores)[::-1][:top_k]

        return [
            {"video_id": self.video_ids[i], "score": float(sim_scores[i]), "reason": "content_based"}
            for i in top_indices
            if sim_scores[i] > 0.05
        ]
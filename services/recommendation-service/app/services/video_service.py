"""
Video Service — fetches video metadata from the Java video-service
via internal HTTP calls for model training.
"""

import logging
from typing import Any

import httpx
import pandas as pd

from app.config import get_settings

logger = logging.getLogger(__name__)


class VideoService:
    """
    Internal client to fetch video metadata from the Java video-service.
    Used during model training to build content profiles.
    """

    def __init__(self):
        self.settings = get_settings()
        self.base_url = self.settings.VIDEO_SERVICE_URL

    async def fetch_all_videos(self, page_size: int = 100) -> pd.DataFrame:
        """
        Fetch all public videos from video-service (paginated).
        Returns a DataFrame suitable for ContentBasedRecommender.fit().
        """
        all_videos: list[dict[str, Any]] = []
        page = 0

        async with httpx.AsyncClient(timeout=30.0) as client:
            while True:
                try:
                    resp = await client.get(
                        f"{self.base_url}/api/v1/videos",
                        params={"page": page, "size": page_size, "sort": "newest"},
                    )
                    resp.raise_for_status()
                    data = resp.json()

                    # ApiResponse<PageResponse<VideoResponse>>
                    result = data.get("result", data.get("data", {}))
                    items = result.get("items", result.get("content", []))

                    if not items:
                        break

                    for v in items:
                        all_videos.append({
                            "video_id": str(v.get("id", "")),
                            "title": v.get("title", ""),
                            "description": v.get("description", ""),
                            "tags": " ".join(t.get("name", "") for t in v.get("tags", [])) if isinstance(v.get("tags"), list) else str(v.get("tags", "")),
                            "category": v.get("categoryName", v.get("category", "")),
                            "channel_id": str(v.get("channelId", "")),
                            "view_count": v.get("viewCount", 0),
                        })

                    total_pages = result.get("totalPages", 1)
                    page += 1
                    if page >= total_pages:
                        break

                except httpx.HTTPError as e:
                    logger.error("Failed to fetch videos page %d: %s", page, e)
                    break

        logger.info("Fetched %d videos from video-service", len(all_videos))
        return pd.DataFrame(all_videos) if all_videos else pd.DataFrame(
            columns=["video_id", "title", "description", "tags", "category", "channel_id", "view_count"]
        )

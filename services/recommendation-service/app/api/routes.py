"""
FastAPI routes for the Recommendation Service.

Endpoints:
  GET  /api/v1/recommendations/feed              - personalized feed (auth required)
  GET  /api/v1/recommendations/similar/{videoId}  - similar videos (public)
  GET  /api/v1/recommendations/trending           - trending videos (public)
  GET  /api/v1/recommendations/explore            - explore/discover feed (public)
  POST /api/v1/recommendations/feedback           - user feedback (auth required)
"""

import logging

from fastapi import APIRouter, Header, HTTPException, Query, Body
from typing import Optional

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/recommendations")

# Injected by main.py during startup
_recommendation_service = None


def set_recommendation_service(service):
    global _recommendation_service
    _recommendation_service = service


def _get_service():
    if not _recommendation_service:
        raise HTTPException(status_code=503, detail="Recommendation service not initialized")
    return _recommendation_service


# ── Personalized Feed (Authenticated) ──
@router.get("/feed")
async def get_recommendation_feed(
    top_k: int = Query(20, ge=1, le=100, description="Number of recommendations"),
    exclude: Optional[str] = Query(None, description="Comma-separated video IDs to exclude"),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
):
    """
    Get personalized video recommendations for the authenticated user.
    Requires X-User-Id header (injected by API Gateway).
    """
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Missing X-User-Id header")

    service = _get_service()
    excluded_ids = [v.strip() for v in exclude.split(",") if v.strip()] if exclude else []

    recommendations = await service.get_recommendations(
        user_id=x_user_id, top_k=top_k, excluded_ids=excluded_ids,
    )

    return {
        "status": "success",
        "message": "Lấy gợi ý thành công",
        "result": {
            "items": recommendations,
            "total": len(recommendations),
        },
    }


# ── Similar Videos (Public) ──
@router.get("/similar/{video_id}")
async def get_similar_videos(
    video_id: str,
    top_k: int = Query(20, ge=1, le=100, description="Number of similar videos"),
):
    """
    Get videos similar to a given video.
    Public endpoint — no authentication required.
    """
    service = _get_service()
    similar = await service.get_similar_videos(video_id=video_id, top_k=top_k)

    return {
        "status": "success",
        "message": "Lấy video tương tự thành công",
        "result": {
            "items": similar,
            "total": len(similar),
        },
    }


# ── Trending Videos (Public) ──
@router.get("/trending")
async def get_trending(
    top_k: int = Query(20, ge=1, le=50, description="Number of trending videos"),
):
    """
    Get trending videos based on recent interaction activity.
    Public endpoint.
    """
    service = _get_service()
    trending = await service.get_trending_videos(top_k=top_k)

    return {
        "status": "success",
        "message": "Lấy video trending thành công",
        "result": {
            "items": trending,
            "total": len(trending),
        },
    }


# ── Explore / Discover Feed (Public, optionally personalized) ──
@router.get("/explore")
async def get_explore_feed(
    top_k: int = Query(20, ge=1, le=50, description="Number of videos"),
    category: Optional[str] = Query(None, description="Filter by category"),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
):
    """
    Explore / Discover feed — mix of popular, trending, and diverse content.
    If user is logged in (X-User-Id present), results are lightly personalized.
    """
    service = _get_service()
    results = await service.get_explore_feed(
        user_id=x_user_id, top_k=top_k, category=category,
    )

    return {
        "status": "success",
        "message": "Lấy explore feed thành công",
        "result": {
            "items": results,
            "total": len(results),
        },
    }


# ── User Feedback (Authenticated) ──
@router.post("/feedback")
async def post_feedback(
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    video_id: str = Body(..., embed=True),
    feedback_type: str = Body("not_interested", embed=True),
):
    """
    Submit user feedback (e.g. 'not_interested') to improve future recommendations.
    """
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Missing X-User-Id header")

    service = _get_service()
    await service.record_feedback(
        user_id=x_user_id, video_id=video_id, feedback_type=feedback_type,
    )

    return {"status": "success", "message": "Phản hồi đã được ghi nhận"}

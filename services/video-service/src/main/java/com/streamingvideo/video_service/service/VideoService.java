package com.streamingvideo.video_service.service;

import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.video_service.dto.request.CreateVideoRequest;
import com.streamingvideo.video_service.dto.request.UpdateVideoRequest;
import com.streamingvideo.video_service.dto.response.VideoResponse;
import com.streamingvideo.video_service.dto.response.VideoStreamResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

public interface VideoService {
    public VideoResponse uploadVideo(MultipartFile file, CreateVideoRequest request, UUID userId, UUID channelId);

    public VideoResponse getVideoById(UUID videoId);

    public PageResponse<VideoResponse> getPublicVideos(int page, int size, String sort);

    public PageResponse<VideoResponse> getTrendingVideos(int page, int size, String sort);

    public VideoResponse updateVideo(UUID videoId, UpdateVideoRequest request, UUID userId);

    public PageResponse<VideoResponse> getVideoByChannelId(UUID channelId);
    public PageResponse<VideoResponse> getVideoByCategory(String categorySlug);
    public PageResponse<VideoResponse> getSubscriptionFeed(UUID userId, int page, int size);

    public void deleteVideo(UUID videoId, UUID userId);

    public VideoStreamResponse getStreamUrl(UUID videoId);
}

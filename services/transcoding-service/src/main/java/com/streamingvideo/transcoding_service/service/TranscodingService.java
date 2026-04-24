package com.streamingvideo.transcoding_service.service;

import com.streamingvideo.common_lib.dto.event.VideoUploadedEvent;

import java.util.UUID;

public interface TranscodingService {
    /**
     * Execute toàn bộ transcoding pipeline cho 1 video.
     */
    void transcodeVideo(VideoUploadedEvent event);

    /**
     * Publish failure event khi transcoding thất bại.
     */
    void publishFailure(UUID videoId, String errorMessage);
}

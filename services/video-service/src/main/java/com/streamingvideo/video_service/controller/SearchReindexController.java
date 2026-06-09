package com.streamingvideo.video_service.controller;

import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.video_service.entity.Video;
import com.streamingvideo.video_service.entity.enums.VideoStatus;
import com.streamingvideo.video_service.event.VideoEventPublisher;
import com.streamingvideo.video_service.repository.VideoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Internal admin endpoint to reindex all READY videos into Elasticsearch
 * via Kafka events. Call POST /internal/api/v1/videos/reindex to trigger.
 */
@Slf4j
@RestController
@RequestMapping("/internal/api/v1/videos")
@RequiredArgsConstructor
public class SearchReindexController {

    private final VideoRepository videoRepository;
    private final VideoEventPublisher videoEventPublisher;

    @PostMapping("/reindex")
    public ResponseEntity<ApiResponse<String>> reindexAllVideos() {
        log.info("Starting full reindex of all READY videos to Elasticsearch...");

        List<Video> readyVideos = videoRepository.findAllByStatus(VideoStatus.READY);
        int success = 0;
        int failed = 0;

        for (Video video : readyVideos) {
            try {
                videoEventPublisher.publishVideoMetadataUpdated(video);
                success++;
                log.info("Reindex event published for videoId={}", video.getId());
            } catch (Exception e) {
                failed++;
                log.error("Failed to publish reindex event for videoId={}: {}", video.getId(), e.getMessage());
            }
        }

        String message = String.format("Reindex completed: %d success, %d failed out of %d total",
                success, failed, readyVideos.size());
        log.info(message);

        return ResponseEntity.ok(ApiResponse.success(message, message));
    }
}

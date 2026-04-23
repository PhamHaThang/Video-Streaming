package com.streamingvideo.video_service.controller;

import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.video_service.dto.response.VideoStreamResponse;
import com.streamingvideo.video_service.repository.VideoRepository;
import com.streamingvideo.video_service.service.VideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/stream")
@RequiredArgsConstructor
public class StreamController {
    private final VideoService videoService;
    private final VideoRepository videoRepository;

    /**
     * Get streaming URLs (HLS + thumbnail) — public.
     */
    @GetMapping("/{videoId}")
    public ResponseEntity<ApiResponse<VideoStreamResponse>> getStreamUrl(@PathVariable UUID videoId) {
        VideoStreamResponse response = videoService.getStreamUrl(videoId);
        return ResponseEntity.ok(ApiResponse.success("Lấy streaming url thành công",response));
    }

    /**
     * Increment view count — public.
     */
    @PostMapping("/{videoId}/view")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> incrementViewCount(@PathVariable UUID videoId) {
        videoRepository.incrementViewCount(videoId);
        return ResponseEntity.ok(ApiResponse.success("Tăng lượt xem thành công", null));
    }
}

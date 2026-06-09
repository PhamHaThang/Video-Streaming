package com.streamingvideo.video_service.controller;

import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.video_service.dto.request.CreateVideoRequest;
import com.streamingvideo.video_service.dto.request.VideoQueryRequest;
import com.streamingvideo.video_service.dto.request.UpdateVideoRequest;
import com.streamingvideo.video_service.dto.response.VideoResponse;
import com.streamingvideo.video_service.service.VideoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/videos")
@RequiredArgsConstructor
public class VideoController {
    private final VideoService videoService;

    /**
     * Upload video — requires authentication.
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<VideoResponse>> uploadVideo(
            @RequestPart("file") MultipartFile file,
            @RequestPart(value = "thumbnail", required = false) MultipartFile thumbnail,
            @Valid @RequestPart("metadata") CreateVideoRequest request,
            @RequestHeader(value = AppHeaders.X_CHANNEL_ID, required = false) UUID channelId,
            Authentication authentication) {

        UUID userId = UUID.fromString(authentication.getName());
        VideoResponse response = videoService.uploadVideo(file, thumbnail, request, userId, channelId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Video upload thành công", response));
    }

    /**
     * Get video by ID — public.
     */
    @GetMapping("/{videoId}")
    public ResponseEntity<ApiResponse<VideoResponse>> getVideoById(@PathVariable UUID videoId) {
        VideoResponse response = videoService.getVideoById(videoId);
        return ResponseEntity.ok(ApiResponse.success("Lấy video thành công", response));
    }

    /**
     * List public videos — paginated, public.
     */
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<VideoResponse>>> getPublicVideos(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "newest") String sort) {

        PageResponse<VideoResponse> response = videoService.getPublicVideos(page, size, sort);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách video thành công", response));
    }

    /**
     * Get many videos by id — authenticated so user-bound pages can resolve private
     * context if needed.
     */
    @PostMapping("/batch")
    public ResponseEntity<ApiResponse<List<VideoResponse>>> getVideosByIds(
            @Valid @RequestBody VideoQueryRequest request) {

        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách video thành công",
                videoService.getVideosByIds(request)));
    }

    /**
     * Get trending videos — public.
     */
    @GetMapping("/trending")
    public ResponseEntity<ApiResponse<PageResponse<VideoResponse>>> getTrendingVideos(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {

        PageResponse<VideoResponse> response = videoService.getTrendingVideos(page, size, "views");
        return ResponseEntity.ok(ApiResponse.success("Lấy video thịnh hành thành công", response));
    }

    /**
     * Get subscription feed — requires authentication.
     */
    @GetMapping("/feed/subscriptions")
    public ResponseEntity<ApiResponse<PageResponse<VideoResponse>>> getSubscriptionFeed(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            Authentication authentication) {

        UUID userId = UUID.fromString(authentication.getName());
        PageResponse<VideoResponse> response = videoService.getSubscriptionFeed(userId, page, size);
        return ResponseEntity.ok(ApiResponse.success("Lấy feed đăng ký thành công", response));
    }

    /**
     * Get videos by channel — public.
     */
    @GetMapping("/channel/{channelId}")
    public ResponseEntity<ApiResponse<PageResponse<VideoResponse>>> getVideosByChannel(
            @PathVariable UUID channelId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "newest") String sort) {

        PageResponse<VideoResponse> response = videoService.getVideoByChannelId(channelId, page, size, sort);
        return ResponseEntity.ok(ApiResponse.success("Lấy video theo kênh thành công", response));
    }

    /**
     * Get videos by category slug — public.
     */
    @GetMapping("/category/{slug}")
    public ResponseEntity<ApiResponse<PageResponse<VideoResponse>>> getVideosByCategory(
            @PathVariable String slug,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "newest") String sort) {

        PageResponse<VideoResponse> response = videoService.getVideoByCategory(slug, page, size, sort);
        return ResponseEntity.ok(ApiResponse.success("Lấy video theo danh mục thành công", response));
    }

    /**
     * Get my videos — requires authentication.
     */
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<PageResponse<VideoResponse>>> getMyVideos(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "newest") String sort,
            Authentication authentication) {

        UUID userId = UUID.fromString(authentication.getName());
        PageResponse<VideoResponse> response = videoService.getMyVideos(userId, page, size, sort);
        return ResponseEntity.ok(ApiResponse.success("Lấy video của tôi thành công", response));
    }

    /**
     * Update video metadata — requires authentication + ownership.
     */
    @PutMapping("/{videoId}")
    public ResponseEntity<ApiResponse<VideoResponse>> updateVideo(
            @PathVariable UUID videoId,
            @Valid @RequestBody UpdateVideoRequest request,
            Authentication authentication) {

        UUID userId = UUID.fromString(authentication.getName());
        VideoResponse response = videoService.updateVideo(videoId, request, userId);
        return ResponseEntity.ok(ApiResponse.success("Update video thành công", response));
    }

    /**
     * Update video thumbnail — requires authentication + ownership.
     */
    @PutMapping(value = "/{videoId}/thumbnail", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<VideoResponse>> updateThumbnail(
            @PathVariable UUID videoId,
            @RequestPart("thumbnail") MultipartFile thumbnail,
            Authentication authentication) {

        UUID userId = UUID.fromString(authentication.getName());
        VideoResponse response = videoService.updateThumbnail(videoId, thumbnail, userId);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật ảnh thu nhỏ thành công", response));
    }

    /**
     * Delete video — requires authentication + ownership.
     */
    @DeleteMapping("/{videoId}")
    public ResponseEntity<ApiResponse<Void>> deleteVideo(
            @PathVariable UUID videoId,
            Authentication authentication) {

        UUID userId = UUID.fromString(authentication.getName());
        videoService.deleteVideo(videoId, userId);
        return ResponseEntity.ok(ApiResponse.success("Xóa video thành công", null));
    }
}

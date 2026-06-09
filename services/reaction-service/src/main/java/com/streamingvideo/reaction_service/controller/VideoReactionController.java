package com.streamingvideo.reaction_service.controller;

import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.reaction_service.dto.response.ReactionResponse;
import com.streamingvideo.reaction_service.entity.enums.ReactionType;
import com.streamingvideo.reaction_service.service.VideoReactionService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reactions/videos")
@RequiredArgsConstructor
public class VideoReactionController {
    private final VideoReactionService videoReactionService;

    @PostMapping("/{videoId}/like")
    public ResponseEntity<ApiResponse<ReactionResponse>> likeVideo(
            @PathVariable UUID videoId,
            @RequestHeader(AppHeaders.X_USER_ID) String userId) {
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin like của video thành công",
                videoReactionService.toggleReaction(UUID.fromString(userId), videoId, ReactionType.LIKE)));
    }

    @PostMapping("/{videoId}/dislike")
    public ResponseEntity<ApiResponse<ReactionResponse>> dislikeVideo(
            @PathVariable UUID videoId,
            @RequestHeader(AppHeaders.X_USER_ID) String userId) {
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin dislike của video thành công",
                videoReactionService.toggleReaction(UUID.fromString(userId), videoId, ReactionType.DISLIKE)));
    }

    @GetMapping("/{videoId}/status")
    public ResponseEntity<ApiResponse<ReactionResponse>> getStatus(
            @PathVariable UUID videoId,
            @RequestHeader(AppHeaders.X_USER_ID) String userId) {
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin trạng thái của video thành công",
                videoReactionService.getStatus(UUID.fromString(userId), videoId)));
    }

    @GetMapping("/liked")
    public ResponseEntity<ApiResponse<PageResponse<UUID>>> getLikedVideos(
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<UUID> result = videoReactionService.getLikedVideoIds(
                UUID.fromString(userId),
                PageRequest.of(page, size, Sort.by("createdAt").descending()));
        PageResponse<UUID> pageResponse = PageResponse.<UUID>builder()
                .data(result.getContent())
                .page(result.getNumber())
                .size(result.getSize())
                .totalPages(result.getTotalPages())
                .totalElements(result.getTotalElements())
                .last(result.isLast())
                .sort(result.getSort().isSorted() ? result.getSort().toString() : null)
                .build();
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách video đã thích thành công", pageResponse));
    }
}


package com.streamingvideo.comment_service.controller;

import com.streamingvideo.comment_service.dto.request.CreateCommentRequest;
import com.streamingvideo.comment_service.dto.request.UpdateCommentRequest;
import com.streamingvideo.comment_service.dto.response.CommentListResponse;
import com.streamingvideo.comment_service.dto.response.CommentResponse;
import com.streamingvideo.comment_service.service.CommentService;
import com.streamingvideo.common_lib.common.UserSnapshot;
import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URLDecoder;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/comments")
@RequiredArgsConstructor
public class CommentController {
    private final CommentService commentService;

    @PostMapping
    public ResponseEntity<ApiResponse<CommentResponse>> createComment(
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
            @RequestHeader(value = AppHeaders.X_USER_DISPLAY_NAME, required = false, defaultValue = "User") String displayName,
            @RequestHeader(value = AppHeaders.X_USER_AVATAR, required = false) String avatarUrl,
            @Valid @RequestBody CreateCommentRequest request) {
        
        String decodedDisplayName = displayName;
        try {
            decodedDisplayName = URLDecoder.decode(displayName, java.nio.charset.StandardCharsets.UTF_8.name());
        } catch (Exception e) {
            // Fallback to original if decoding fails
        }

        CommentResponse commentResponse = commentService.createComment(
                UserSnapshot.builder()
                        .userId(userId.toString())
                        .displayName(decodedDisplayName)
                        .avatarUrl(avatarUrl)
                        .build(),
                request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo comment thành công", commentResponse));
    }

    @GetMapping("/video/{videoId}")
    public ResponseEntity<ApiResponse<CommentListResponse>> getComments(
            @PathVariable String videoId,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(defaultValue = "newest") String sort) {
        return ResponseEntity.ok(
                ApiResponse.success("Lấy danh sách comment thành công", commentService.getComments(videoId, Math.min(limit, 50), sort)));
    }

    @GetMapping("/{commentId}/replies")
    public ResponseEntity<ApiResponse<CommentListResponse>> getReplies(
            @PathVariable String commentId,
            @RequestParam(defaultValue = "20") int limit) {
        return ResponseEntity.ok(
                ApiResponse.success("Lấy danh sách reply của comment thành công", commentService.getReplies(commentId, limit)));
    }
    @PutMapping("/{commentId}")
    public ResponseEntity<ApiResponse<CommentResponse>> updateComment(
            @PathVariable String commentId,
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @Valid @RequestBody UpdateCommentRequest request) {
        return ResponseEntity.ok(
                ApiResponse.success("Cập nhật comment thành công", commentService.updateComment(commentId, userId, request)));
    }

    @DeleteMapping("/{commentId}")
    public ResponseEntity<ApiResponse<Void>> deleteComment(
            @PathVariable String commentId,
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @RequestHeader(value = AppHeaders.X_USER_ROLE, required = false, defaultValue = "") String roles) {
        commentService.deleteComment(commentId, userId, roles);
        return ResponseEntity.ok(ApiResponse.success("Xóa comment thành công", null));
    }
    @PostMapping("/{commentId}/pin")
    public ResponseEntity<ApiResponse<CommentResponse>> pinComment(
            @PathVariable String commentId,
            @RequestParam String videoId) {
        return ResponseEntity.ok(ApiResponse.success("Toggle Pin Comment thành công",commentService.togglePinComment(commentId, videoId)));
    }
    @PostMapping("/{commentId}/heart")
    public ResponseEntity<ApiResponse<CommentResponse>> heartComment(
            @PathVariable String commentId) {
        return ResponseEntity.ok(ApiResponse.success("Toggle Heart Comment thành công", commentService.toggleHeartComment(commentId)));
    }

    @GetMapping("/count/{videoId}")
    public ResponseEntity<ApiResponse<Long>> getCommentCount(@PathVariable String videoId) {
        return ResponseEntity.ok(ApiResponse.success(commentService.getCommentCount(videoId)));
    }

}

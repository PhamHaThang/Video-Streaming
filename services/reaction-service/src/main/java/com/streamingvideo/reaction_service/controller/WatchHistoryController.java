package com.streamingvideo.reaction_service.controller;

import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.reaction_service.dto.request.WatchProgressRequest;
import com.streamingvideo.reaction_service.service.WatchHistoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reactions/history")
@RequiredArgsConstructor
public class WatchHistoryController {
    private final WatchHistoryService watchHistoryService;

    @PostMapping
    public ResponseEntity<ApiResponse<Void>> recordProgress(
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @Valid @RequestBody WatchProgressRequest request) {
        watchHistoryService.recordWatchProgress(UUID.fromString(userId), request);
        return ResponseEntity.ok(ApiResponse.success("Ghi nhận tiến trình xem video thành công", null));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<?>> getHistory(
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success("Lấy lịch sử xem video thành công",
                watchHistoryService.getHistory(UUID.fromString(userId), PageRequest.of(page, size))));
    }

    @DeleteMapping("/{videoId}")
    public ResponseEntity<ApiResponse<Void>> removeFromHistory(
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @PathVariable UUID videoId) {
        watchHistoryService.removeFromHistory(UUID.fromString(userId), videoId);
        return ResponseEntity.ok(ApiResponse.success("Xóa video khỏi lịch sử thành công", null));
    }

    @DeleteMapping
    public ResponseEntity<ApiResponse<Void>> clearHistory(@RequestHeader(AppHeaders.X_USER_ID) String userId) {
        watchHistoryService.clearHistory(UUID.fromString(userId));
        return ResponseEntity.ok(ApiResponse.success("Xóa toàn bộ video khỏi lịch sử thành công", null));
    }
}

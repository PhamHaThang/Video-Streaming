package com.streamingvideo.reaction_service.controller;

import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.reaction_service.dto.response.WatchLaterResponse;
import com.streamingvideo.reaction_service.service.WatchLaterService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reactions/watch-later")
@RequiredArgsConstructor
public class WatchLaterController {
    private final WatchLaterService watchLaterService;

    @PostMapping("/{videoId}")
    public ResponseEntity<ApiResponse<Void>> addToWatchLater(
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @PathVariable UUID videoId) {
        watchLaterService.addToWatchLater(UUID.fromString(userId), videoId);
        return ResponseEntity.ok(ApiResponse.success("Thêm vào danh sách xem sau thành công", null));
    }

    @DeleteMapping("/{videoId}")
    public ResponseEntity<ApiResponse<Void>> removeFromWatchLater(
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @PathVariable UUID videoId) {
        watchLaterService.removeFromWatchLater(UUID.fromString(userId), videoId);
        return ResponseEntity.ok(ApiResponse.success("Xóa khỏi danh sách xem sau thành công", null));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<WatchLaterResponse>>> getWatchLaterList(
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách xem sau thành công",
                watchLaterService.getWatchLaterList(UUID.fromString(userId), PageRequest.of(page, size))));
    }

    @GetMapping("/{videoId}/check")
    public ResponseEntity<ApiResponse<Boolean>> isInWatchLater(
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @PathVariable UUID videoId) {
        boolean isInWatchLater = watchLaterService.isInWatchLater(UUID.fromString(userId), videoId);
        String message = isInWatchLater ? "Video có trong danh sách xem sau" : "Video không có trong danh sách xem sau";
        return ResponseEntity.ok(ApiResponse.success(message, isInWatchLater));
    }
}

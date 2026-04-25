package com.streamingvideo.channel_service.controller;

import com.streamingvideo.channel_service.dto.response.SubscriptionResponse;
import com.streamingvideo.channel_service.service.SubscriptionService;
import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/subscriptions")
@RequiredArgsConstructor
public class SubscriptionController {
    private final SubscriptionService subscriptionService;

    @PostMapping("/{channelId}")
    public ResponseEntity<ApiResponse<Void>> subscribe(
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
            @PathVariable UUID channelId) {
        subscriptionService.subscribeToChannel(userId, channelId);
        return ResponseEntity.ok(ApiResponse.success("Đăng ký kênh thành công", null));
    }

    @DeleteMapping("/{channelId}")
    public ResponseEntity<ApiResponse<Void>> unsubscribe(
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
            @PathVariable UUID channelId) {
        subscriptionService.unsubscribeFromChannel(userId, channelId);
        return ResponseEntity.ok(ApiResponse.success("Hủy đăng ký kênh thành công", null));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<SubscriptionResponse>>> getSubscriptions(
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
            Pageable pageable) {
        return ResponseEntity.ok(
                ApiResponse.success("Lấy danh sách kênh đã đăng ký thành công", subscriptionService.getUserSubscriptions(userId, pageable)));
    }

    @GetMapping("/{channelId}/status")
    public ResponseEntity<ApiResponse<Boolean>> isSubscribed(
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
            @PathVariable UUID channelId) {
        return ResponseEntity.ok(ApiResponse.success("Lấy trạng thái đăng ký kênh thành công", subscriptionService.isUserSubscribedToChannel(userId, channelId)));
    }

    @PutMapping("/{channelId}/bell")
    public ResponseEntity<ApiResponse<Void>> toggleBell(
            @RequestHeader(AppHeaders.X_USER_ID) UUID userId,
            @PathVariable UUID channelId,
            @RequestParam boolean enabled) {
        subscriptionService.toggleSubscriptionBell(userId, channelId, enabled);
        return ResponseEntity.ok(ApiResponse.success("Toggle bell thành công", null));
    }


}

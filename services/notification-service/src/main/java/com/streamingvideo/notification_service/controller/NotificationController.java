package com.streamingvideo.notification_service.controller;

import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.notification_service.dto.respone.NotificationResponse;
import com.streamingvideo.notification_service.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RequiredArgsConstructor
@RequestMapping("/api/v1/notifications")
@RestController
public class NotificationController {
    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<NotificationResponse>>> getNotifications(
            @RequestHeader(AppHeaders.X_USER_ID) String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách thông báo thành công",
                notificationService.getNotifications(userId, PageRequest.of(page, size))));
    }
    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount(
            @RequestHeader(AppHeaders.X_USER_ID) String userId) {
        return ResponseEntity.ok(ApiResponse.success("Lấy số lượng thông báo chưa đọc thành công",
                notificationService.countUnreadNotifications(userId)));
    }
    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@PathVariable String id) {
        notificationService.markAsRead(id);
        return ResponseEntity.ok(ApiResponse.success("Đánh dấu thông báo đã đọc thành công", null));
    }
    @PutMapping("/read-all")
    public ResponseEntity<ApiResponse<Void>> markAllAsRead(@RequestHeader(AppHeaders.X_USER_ID) String userId) {
        notificationService.markAllAsRead(userId);
        return ResponseEntity.ok(ApiResponse.success("Đánh dấu tất cả thông báo đã đọc thành công", null));
    }
}

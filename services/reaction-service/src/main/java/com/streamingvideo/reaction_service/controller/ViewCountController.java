package com.streamingvideo.reaction_service.controller;

import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.reaction_service.service.ViewCountService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reactions/videos")
@RequiredArgsConstructor
public class ViewCountController {
    private final ViewCountService viewCountService;

    @PostMapping("/{videoId}/view")
    public ResponseEntity<ApiResponse<Boolean>> recordView(
            @PathVariable UUID videoId,
            @RequestHeader(value = AppHeaders.X_USER_ID, required = false) String userId,
            HttpServletRequest request) {
        UUID userUuid = (userId != null && !userId.isEmpty()) ? UUID.fromString(userId) : null;
        String ipAddress = getClientIp(request);
        boolean counted = viewCountService.recordView(videoId, userUuid, ipAddress);
        String message = counted ? "View đã được ghi nhận" : "View đã tồn tại, không tính lại";
        return ResponseEntity.ok(ApiResponse.success(message, counted));
    }

    @GetMapping("/{videoId}/views")
    public ResponseEntity<ApiResponse<Long>> getViewCount(@PathVariable UUID videoId) {
        return ResponseEntity.ok(ApiResponse.success("Lấy số lượng view thành công",
                viewCountService.getViewCount(videoId)));
    }

    private String getClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader(AppHeaders.X_FORWARDED_FOR);
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}

package com.streamingvideo.analytics_service.controller;

import com.streamingvideo.analytics_service.dto.response.ChannelOverviewResponse;
import com.streamingvideo.analytics_service.dto.response.TimeSeriesPoint;
import com.streamingvideo.analytics_service.service.ChannelAnalyticsService;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/analytics/channel")
@RequiredArgsConstructor
public class ChannelAnalyticsController {

    private final ChannelAnalyticsService channelAnalyticsService;

    /**
     * GET /api/v1/analytics/channel/{channelId}/overview?days=28
     * Returns aggregated channel-level metrics.
     */
    @GetMapping("/{channelId}/overview")
    public ResponseEntity<ApiResponse<ChannelOverviewResponse>> getOverview(
            @PathVariable UUID channelId,
            @RequestParam(defaultValue = "28") int days) {
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin tổng quan kênh thành công",
                channelAnalyticsService.getOverview(channelId, days)));
    }

    /**
     * GET /api/v1/analytics/channel/{channelId}/subscribers?start=...&end=...
     * Returns subscriber growth time series.
     */
    @GetMapping("/{channelId}/subscribers")
    public ResponseEntity<ApiResponse<List<TimeSeriesPoint>>> getSubscriberGrowth(
            @PathVariable UUID channelId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin tăng trưởng người đăng ký kênh thành công",
                channelAnalyticsService.getSubscriberGrowth(channelId, start, end)));
    }

    /**
     * GET /api/v1/analytics/channel/{channelId}/views?start=...&end=...
     * Returns channel views time series.
     */
    @GetMapping("/{channelId}/views")
    public ResponseEntity<ApiResponse<List<TimeSeriesPoint>>> getViewsTimeSeries(
            @PathVariable UUID channelId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin lượt xem kênh thành công",
                channelAnalyticsService.getViewsTimeSeries(channelId, start, end)));
    }
}

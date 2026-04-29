package com.streamingvideo.analytics_service.controller;

import com.streamingvideo.analytics_service.dto.response.TimeSeriesPoint;
import com.streamingvideo.analytics_service.dto.response.VideoOverviewResponse;
import com.streamingvideo.analytics_service.service.VideoAnalyticsService;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/analytics/videos")
@RequiredArgsConstructor
public class VideoAnalyticsController {

    private final VideoAnalyticsService analyticsService;

    /**
     * GET /api/v1/analytics/videos/{videoId}/overview?days=28
     * Returns aggregated metrics for a video over the specified period.
     */
    @GetMapping("/{videoId}/overview")
    public ResponseEntity<ApiResponse<VideoOverviewResponse>> getOverview(
            @PathVariable UUID videoId,
            @RequestParam(defaultValue = "28") int days) {
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin tổng quan video thành công",
                analyticsService.getOverview(videoId, days)));
    }

    /**
     * GET /api/v1/analytics/videos/{videoId}/views?start=...&end=...
     * Returns view count time series for a video.
     */
    @GetMapping("/{videoId}/views")
    public ResponseEntity<ApiResponse<List<TimeSeriesPoint>>> getViews(
            @PathVariable UUID videoId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin lượt xem video thành công",
                analyticsService.getViewsTimeSeries(videoId, start, end)));
    }
}

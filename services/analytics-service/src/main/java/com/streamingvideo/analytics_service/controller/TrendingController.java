package com.streamingvideo.analytics_service.controller;

import com.streamingvideo.analytics_service.service.TrendingService;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/analytics")
@RequiredArgsConstructor
public class TrendingController {

    private final TrendingService trendingService;

    /**
     * GET /api/v1/analytics/trending?limit=20
     * Public endpoint — returns trending video IDs based on the trending algorithm.
     */
    @GetMapping("/trending")
    public ResponseEntity<ApiResponse<List<String>>> getTrending(
            @RequestParam(defaultValue = "20") int limit) {
        return ResponseEntity.ok(ApiResponse.success(
                trendingService.getTrendingVideoIds(limit)));
    }
}

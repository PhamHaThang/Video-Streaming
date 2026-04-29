package com.streamingvideo.analytics_service.service;

import com.streamingvideo.analytics_service.dto.response.TimeSeriesPoint;
import com.streamingvideo.analytics_service.dto.response.VideoOverviewResponse;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface VideoAnalyticsService {
    public List<TimeSeriesPoint> getViewsTimeSeries(UUID videoId, LocalDate start, LocalDate end);
    public VideoOverviewResponse getOverview(UUID videoId, int days);
}

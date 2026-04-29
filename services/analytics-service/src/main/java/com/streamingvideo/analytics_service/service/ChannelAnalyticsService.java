package com.streamingvideo.analytics_service.service;

import com.streamingvideo.analytics_service.dto.response.ChannelOverviewResponse;
import com.streamingvideo.analytics_service.dto.response.TimeSeriesPoint;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface ChannelAnalyticsService {
    ChannelOverviewResponse getOverview(UUID channelId, int days);

    List<TimeSeriesPoint> getSubscriberGrowth(UUID channelId, LocalDate start, LocalDate end);

    List<TimeSeriesPoint> getViewsTimeSeries(UUID channelId, LocalDate start, LocalDate end);
}

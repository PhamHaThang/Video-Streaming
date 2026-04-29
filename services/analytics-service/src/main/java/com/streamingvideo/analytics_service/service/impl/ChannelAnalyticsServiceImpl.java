package com.streamingvideo.analytics_service.service.impl;

import com.streamingvideo.analytics_service.dto.response.ChannelOverviewResponse;
import com.streamingvideo.analytics_service.dto.response.TimeSeriesPoint;
import com.streamingvideo.analytics_service.repository.ClickHouseRepository;
import com.streamingvideo.analytics_service.service.ChannelAnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChannelAnalyticsServiceImpl implements ChannelAnalyticsService {

    private final ClickHouseRepository repo;

    @Override
    public ChannelOverviewResponse getOverview(UUID channelId, int days) {
        return repo.getChannelOverview(channelId, days);
    }

    @Override
    public List<TimeSeriesPoint> getSubscriberGrowth(UUID channelId, LocalDate start, LocalDate end) {
        return repo.getChannelSubscriberGrowth(channelId, start, end);
    }

    @Override
    public List<TimeSeriesPoint> getViewsTimeSeries(UUID channelId, LocalDate start, LocalDate end) {
        return repo.getChannelViewsTimeSeries(channelId, start, end);
    }
}

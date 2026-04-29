package com.streamingvideo.analytics_service.service.impl;

import com.streamingvideo.analytics_service.dto.response.TimeSeriesPoint;
import com.streamingvideo.analytics_service.dto.response.VideoOverviewResponse;
import com.streamingvideo.analytics_service.repository.ClickHouseRepository;
import com.streamingvideo.analytics_service.service.VideoAnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class VideoAnalyticsServiceImpl implements VideoAnalyticsService {

    private final ClickHouseRepository repo;

    @Override
    public VideoOverviewResponse getOverview(UUID videoId, int days) {
        VideoOverviewResponse overview = repo.getVideoOverview(videoId, days);
        List<TimeSeriesPoint> timeSeries = repo.getVideoViewsTimeSeries(
                videoId, LocalDate.now().minusDays(days), LocalDate.now());
        overview.setViewsTimeSeries(timeSeries);
        return overview;
    }

    @Override
    public List<TimeSeriesPoint> getViewsTimeSeries(UUID videoId, LocalDate start, LocalDate end) {
        return repo.getVideoViewsTimeSeries(videoId, start, end);
    }
}

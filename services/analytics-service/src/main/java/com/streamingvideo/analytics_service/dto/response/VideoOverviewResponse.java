package com.streamingvideo.analytics_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoOverviewResponse {
    private String videoId;
    private String period;
    private long totalViews;
    private double totalWatchTimeHours;
    private double avgViewPercent;
    private long likes;
    private long dislikes;
    private long comments;
    private long uniqueViewers;
    private List<TimeSeriesPoint> viewsTimeSeries;
}

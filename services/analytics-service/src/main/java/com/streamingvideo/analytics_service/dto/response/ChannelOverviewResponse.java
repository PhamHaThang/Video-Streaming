package com.streamingvideo.analytics_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChannelOverviewResponse {
    private String channelId;
    private String period;
    private long totalViews;
    private double totalWatchTimeHours;
    private long newSubscribers;
    private long uniqueViewers;
}

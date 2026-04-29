package com.streamingvideo.analytics_service.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoEvent {
    private String eventType;   // VIEW, LIKE, DISLIKE, COMMENT, SHARE, SUBSCRIBE
    private UUID videoId;
    private UUID channelId;
    private UUID userId;
    private String category;
    private int watchDuration;  // seconds
    private int totalDuration;
    private float watchPercent;
    private String deviceType;  // mobile, desktop, tablet
    private String country;
}

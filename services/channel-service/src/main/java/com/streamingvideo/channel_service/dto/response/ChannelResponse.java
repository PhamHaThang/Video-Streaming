package com.streamingvideo.channel_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChannelResponse {
    private UUID channelId;
    private UUID userId;
    private String channelName;
    private String handle;
    private String description;
    private String avatarUrl;
    private String bannerUrl;
    private Long subscriberCount;
    private Long totalViews;
    private Integer videoCount;
    private Boolean isVerified;
    private Map<String, String> socialLinks;
    private LocalDateTime createdAt;
}

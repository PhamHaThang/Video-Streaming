package com.streamingvideo.channel_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SubscriptionResponse {
    private UUID channelId;
    private String channelName;
    private String handle;
    private String avatarUrl;
    private Boolean bellEnabled;
    private LocalDateTime subscribedAt;
}

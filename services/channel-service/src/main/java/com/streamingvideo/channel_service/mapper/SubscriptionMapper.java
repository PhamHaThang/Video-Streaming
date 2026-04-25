package com.streamingvideo.channel_service.mapper;

import com.streamingvideo.channel_service.dto.response.SubscriptionResponse;
import com.streamingvideo.channel_service.entity.Subscription;

public class SubscriptionMapper {
    public static SubscriptionResponse toSubscriptionResponse(Subscription sub) {
        return SubscriptionResponse.builder()
                .channelId(sub.getChannel().getId())
                .channelName(sub.getChannel().getChannelName())
                .handle(sub.getChannel().getHandle())
                .avatarUrl(sub.getChannel().getAvatarUrl())
                .bellEnabled(sub.getBellEnabled())
                .subscribedAt(sub.getCreatedAt())
                .build();
    }
}

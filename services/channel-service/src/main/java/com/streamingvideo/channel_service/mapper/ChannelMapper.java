package com.streamingvideo.channel_service.mapper;

import com.streamingvideo.channel_service.dto.request.CreateChannelRequest;
import com.streamingvideo.channel_service.dto.response.ChannelResponse;
import com.streamingvideo.channel_service.entity.Channel;

import java.util.UUID;

public class ChannelMapper {
    public static ChannelResponse toChannelResponse(Channel channel) {
        if (channel == null) return null;

        return ChannelResponse.builder()
                .channelId(channel.getId())
                .userId(channel.getUserId())
                .channelName(channel.getChannelName())
                .handle(channel.getHandle())
                .description(channel.getDescription())
                .avatarUrl(channel.getAvatarUrl())
                .bannerUrl(channel.getBannerUrl())
                .subscriberCount(channel.getSubscriberCount())
                .totalViews(channel.getTotalViews())
                .videoCount(channel.getVideoCount())
                .isVerified(channel.getIsVerified())
                .socialLinks(channel.getSocialLinks())
                .createdAt(channel.getCreatedAt())
                .build();
    }
    public static Channel toChannel(CreateChannelRequest request, UUID userId) {
        if (request == null) return null;

        return Channel.builder()
                .userId(userId)
                .channelName(request.getChannelName())
                .handle(request.getHandle())
                .description(request.getDescription())
                .socialLinks(request.getSocialLinks())
                .build();
    }
}

package com.streamingvideo.channel_service.service;

import com.streamingvideo.channel_service.dto.response.SubscriptionResponse;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface SubscriptionService {
    public void subscribeToChannel(UUID userId, UUID channelId);
    public void unsubscribeFromChannel(UUID userId, UUID channelId);
    public PageResponse<SubscriptionResponse> getUserSubscriptions(UUID userId, Pageable pageable);
    public boolean isUserSubscribedToChannel(UUID userId, UUID channelId);

    public void toggleSubscriptionBell(UUID userId, UUID channelId, boolean enable);

    public List<UUID> getSubscribedChannelIds(UUID userId);
}

package com.streamingvideo.channel_service.service;

import com.streamingvideo.channel_service.dto.request.CreateChannelRequest;
import com.streamingvideo.channel_service.dto.request.UpdateChannelRequest;
import com.streamingvideo.channel_service.dto.response.ChannelResponse;

import java.util.UUID;

public interface ChannelService {
    public ChannelResponse createChannel(UUID userId, CreateChannelRequest request);
    public ChannelResponse getChannelById(UUID channelId);
    public ChannelResponse getChannelByHandle(String handle);
    public ChannelResponse getChannelByUserId(UUID userId);
    public ChannelResponse updateChannel(UUID channelId, UUID userId, UpdateChannelRequest request);
    public void deleteChannel(UUID channelId, UUID userId);
}

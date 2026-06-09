package com.streamingvideo.channel_service.service;

import com.streamingvideo.channel_service.dto.request.CreateChannelRequest;
import com.streamingvideo.channel_service.dto.request.UpdateChannelRequest;
import com.streamingvideo.channel_service.dto.response.ChannelResponse;
import org.springframework.web.multipart.MultipartFile;

import com.streamingvideo.channel_service.controller.InternalChannelController.ChannelSnapshotDto;

import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface ChannelService {

    Map<UUID, ChannelSnapshotDto> getChannelSnapshots(List<UUID> channelIds);
    public ChannelResponse createChannel(UUID userId, CreateChannelRequest request);

    public ChannelResponse getChannelById(UUID channelId);

    public boolean isChannelOwner(UUID channelId, UUID userId);

    public ChannelResponse getChannelByHandle(String handle);

    public ChannelResponse getChannelByUserId(UUID userId);

    public ChannelResponse updateChannel(UUID channelId, UUID userId, UpdateChannelRequest request);

    public void deleteChannel(UUID channelId, UUID userId);

    public void deleteUserData(UUID userId);

    public ChannelResponse uploadAvatar(UUID channelId, UUID userId, MultipartFile file);

    public ChannelResponse uploadBanner(UUID channelId, UUID userId, MultipartFile file);
}

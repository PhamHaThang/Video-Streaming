package com.streamingvideo.channel_service.service.impl;

import com.streamingvideo.channel_service.dto.request.CreateChannelRequest;
import com.streamingvideo.channel_service.dto.request.UpdateChannelRequest;
import com.streamingvideo.channel_service.dto.response.ChannelResponse;
import com.streamingvideo.channel_service.entity.Channel;
import com.streamingvideo.channel_service.event.ChannelEventPublisher;
import com.streamingvideo.channel_service.mapper.ChannelMapper;
import com.streamingvideo.channel_service.repository.ChannelRepository;
import com.streamingvideo.channel_service.service.ChannelService;
import com.streamingvideo.channel_service.service.MinioStorageService;
import com.streamingvideo.channel_service.service.SubscriberCountService;
import com.streamingvideo.common_lib.dto.event.ChannelCreatedEvent;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChannelServiceImpl implements ChannelService {
    private final ChannelRepository channelRepository;
    private final SubscriberCountService subscriberCountService;
    private final ChannelEventPublisher channelEventPublisher;
    private final MinioStorageService minioStorageService;

    @Override
    @Transactional
    public ChannelResponse createChannel(UUID userId, CreateChannelRequest request) {
        if (channelRepository.existsByHandle(request.getHandle())) {
            throw new AppException(ErrorCode.CHANNEL_HANDLE_EXISTED,
                    "Channel handle " + request.getHandle() + " đã tồn tại");
        }
        Channel channel = ChannelMapper.toChannel(request, userId);
        channel = channelRepository.save(channel);

        channelEventPublisher.publishChannelCreatedEvent(ChannelCreatedEvent.builder()
                .channelId(channel.getId().toString())
                .userId(channel.getUserId().toString())
                .channelName(channel.getChannelName())
                .build());

        log.info("Created channel '{}' for userId={}", channel.getHandle(), userId);
        return ChannelMapper.toChannelResponse(channel);
    }

    @Override
    @Transactional(readOnly = true)
    public ChannelResponse getChannelById(UUID channelId) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new AppException(ErrorCode.CHANNEL_NOT_FOUND,
                        "Channel với id " + channelId + " không tồn tại"));
        ChannelResponse response = ChannelMapper.toChannelResponse(channel);
        response.setSubscriberCount(subscriberCountService.getCount(channelId));
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isChannelOwner(UUID channelId, UUID userId) {
        return channelRepository.findById(channelId)
                .map(channel -> channel.getUserId().equals(userId))
                .orElse(false);
    }

    @Override
    @Transactional(readOnly = true)
    public ChannelResponse getChannelByHandle(String handle) {
        Channel channel = channelRepository.findByHandle(handle)
                .orElseThrow(() -> new AppException(ErrorCode.CHANNEL_NOT_FOUND,
                        "Channel với handle " + handle + " không tồn tại"));
        ChannelResponse response = ChannelMapper.toChannelResponse(channel);
        response.setSubscriberCount(subscriberCountService.getCount(channel.getId()));
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public ChannelResponse getChannelByUserId(UUID userId) {
        Channel channel = channelRepository.findByUserId(userId)
                .orElseThrow(
                        () -> new AppException(ErrorCode.CHANNEL_NOT_FOUND, "Không tìm thấy kênh của user " + userId));
        ChannelResponse response = ChannelMapper.toChannelResponse(channel);
        response.setSubscriberCount(subscriberCountService.getCount(channel.getId()));
        return response;
    }

    @Override
    @Transactional
    public ChannelResponse updateChannel(UUID channelId, UUID userId, UpdateChannelRequest request) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new AppException(ErrorCode.CHANNEL_NOT_FOUND,
                        "Channel với id " + channelId + " không tồn tại"));
        if (!channel.getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED, "Bạn không có quyền cập nhật channel này");
        }
        if (request.getChannelName() != null)
            channel.setChannelName(request.getChannelName());
        if (request.getDescription() != null)
            channel.setDescription(request.getDescription());
        if (request.getAvatarUrl() != null)
            channel.setAvatarUrl(request.getAvatarUrl());
        if (request.getBannerUrl() != null)
            channel.setBannerUrl(request.getBannerUrl());
        if (request.getSocialLinks() != null)
            channel.setSocialLinks(request.getSocialLinks());

        channel = channelRepository.save(channel);
        log.info("Updated channel '{}' by userId={}", channel.getHandle(), userId);
        return ChannelMapper.toChannelResponse(channel);
    }

    @Override
    @Transactional
    public void deleteChannel(UUID channelId, UUID userId) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new AppException(ErrorCode.CHANNEL_NOT_FOUND,
                        "Channel với id " + channelId + " không tồn tại"));
        if (!channel.getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED, "Bạn không có quyền xóa channel này");
        }
        channelRepository.delete(channel);
        log.info("Deleted channel '{}' by userId={}", channel.getHandle(), userId);
    }

    @Override
    @Transactional
    public ChannelResponse uploadAvatar(UUID channelId, UUID userId, MultipartFile file) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new AppException(ErrorCode.CHANNEL_NOT_FOUND, "Channel không tồn tại"));
        if (!channel.getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED, "Bạn không có quyền cập nhật channel này");
        }
        String extension = getFileExtension(file.getOriginalFilename());
        String objectKey = "channels/" + channelId + "/avatar" + extension;
        String url = minioStorageService.uploadFile(objectKey, file);
        channel.setAvatarUrl(url);
        channel = channelRepository.save(channel);
        log.info("Uploaded avatar for channel '{}'", channel.getHandle());
        return ChannelMapper.toChannelResponse(channel);
    }

    @Override
    @Transactional
    public ChannelResponse uploadBanner(UUID channelId, UUID userId, MultipartFile file) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new AppException(ErrorCode.CHANNEL_NOT_FOUND, "Channel không tồn tại"));
        if (!channel.getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED, "Bạn không có quyền cập nhật channel này");
        }
        String extension = getFileExtension(file.getOriginalFilename());
        String objectKey = "channels/" + channelId + "/banner" + extension;
        String url = minioStorageService.uploadFile(objectKey, file);
        channel.setBannerUrl(url);
        channel = channelRepository.save(channel);
        log.info("Uploaded banner for channel '{}'", channel.getHandle());
        return ChannelMapper.toChannelResponse(channel);
    }

    private String getFileExtension(String filename) {
        if (filename == null || !filename.contains("."))
            return ".jpg";
        return filename.substring(filename.lastIndexOf("."));
    }
}

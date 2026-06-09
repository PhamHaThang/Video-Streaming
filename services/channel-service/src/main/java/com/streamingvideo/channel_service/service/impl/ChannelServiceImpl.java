package com.streamingvideo.channel_service.service.impl;

import com.streamingvideo.channel_service.config.ChannelProperties;
import com.streamingvideo.channel_service.dto.request.CreateChannelRequest;
import com.streamingvideo.channel_service.dto.request.UpdateChannelRequest;
import com.streamingvideo.channel_service.dto.response.ChannelResponse;
import com.streamingvideo.channel_service.entity.Channel;
import com.streamingvideo.channel_service.event.ChannelEventPublisher;
import com.streamingvideo.channel_service.mapper.ChannelMapper;
import com.streamingvideo.channel_service.repository.ChannelRepository;
import com.streamingvideo.channel_service.repository.PlaylistRepository;
import com.streamingvideo.channel_service.repository.PlaylistVideoRepository;
import com.streamingvideo.channel_service.repository.SubscriptionRepository;
import com.streamingvideo.channel_service.entity.Playlist;
import com.streamingvideo.channel_service.service.ChannelService;
import com.streamingvideo.channel_service.service.MinioStorageService;
import com.streamingvideo.channel_service.service.SubscriberCountService;
import com.streamingvideo.common_lib.dto.event.ChannelCreatedEvent;
import com.streamingvideo.common_lib.dto.event.ChannelUpdatedEvent;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;
import java.util.stream.Collectors;

import com.streamingvideo.channel_service.controller.InternalChannelController.ChannelSnapshotDto;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChannelServiceImpl implements ChannelService {
    private final ChannelRepository channelRepository;
    private final PlaylistRepository playlistRepository;
    private final PlaylistVideoRepository playlistVideoRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriberCountService subscriberCountService;
    private final ChannelEventPublisher channelEventPublisher;
    private final MinioStorageService minioStorageService;
    private final ChannelProperties channelProperties;

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, ChannelSnapshotDto> getChannelSnapshots(List<UUID> channelIds) {
        if (channelIds == null || channelIds.isEmpty()) {
            return Map.of();
        }
        List<UUID> uniqueIds = channelIds.stream().distinct().toList();
        return channelRepository.findAllById(uniqueIds).stream()
                .collect(Collectors.toMap(
                        Channel::getId,
                        ch -> ChannelSnapshotDto.builder()
                                .channelId(ch.getId())
                                .channelName(ch.getChannelName())
                                .avatarUrl(ch.getAvatarUrl())
                                .build()
                ));
    }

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
        if (request.getHandle() != null && !request.getHandle().equals(channel.getHandle())) {
            if (channelRepository.existsByHandle(request.getHandle())) {
                throw new AppException(ErrorCode.CHANNEL_HANDLE_EXISTED, "Channel handle " + request.getHandle() + " đã tồn tại");
            }
            channel.setHandle(request.getHandle());
        }
        if (request.getAvatarUrl() != null)
            channel.setAvatarUrl(request.getAvatarUrl());
        if (request.getBannerUrl() != null)
            channel.setBannerUrl(request.getBannerUrl());
        if (request.getSocialLinks() != null)
            channel.setSocialLinks(request.getSocialLinks());

        channel = channelRepository.save(channel);
        channelEventPublisher.publishChannelUpdatedEvent(ChannelUpdatedEvent.builder()
                .channelId(channel.getId().toString())
                .channelName(channel.getChannelName())
                .handle(channel.getHandle())
                .description(channel.getDescription())
                .avatarUrl(channel.getAvatarUrl())
                .isVerified(channel.getIsVerified())
                .subscriberCount(channel.getSubscriberCount())
                .totalViews(channel.getTotalViews())
                .build());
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
        
        // Xóa playlist và playlist_video
        List<Playlist> playlists = playlistRepository.findByChannel_Id(channelId);
        for (Playlist p : playlists) {
            playlistVideoRepository.deleteByPlaylistId(p.getId());
        }
        playlistRepository.deleteByChannel_Id(channelId);

        // Xóa subscription đến channel này
        subscriptionRepository.deleteByChannel_Id(channelId);

        // Xóa avatar và banner trong MinIO
        deleteOldFileFromMinio(channel.getAvatarUrl());
        deleteOldFileFromMinio(channel.getBannerUrl());
        channelRepository.delete(channel);
        log.info("Deleted channel '{}' by userId={}", channel.getHandle(), userId);
    }

    @Override
    @Transactional
    public void deleteUserData(UUID userId) {
        // Xóa các đăng ký của user này (user đi subscribe kênh khác)
        subscriptionRepository.deleteByUserId(userId);
        
        // Tìm và xóa channel của user này nếu có
        channelRepository.findByUserId(userId).ifPresent(channel -> {
            deleteChannel(channel.getId(), userId);
        });
        log.info("Deleted user data for userId={}", userId);
    }

    @Override
    @Transactional
    public ChannelResponse uploadAvatar(UUID channelId, UUID userId, MultipartFile file) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new AppException(ErrorCode.CHANNEL_NOT_FOUND, "Channel không tồn tại"));
        if (!channel.getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED, "Bạn không có quyền cập nhật channel này");
        }
        // Xóa avatar cũ trong MinIO nếu có
        deleteOldFileFromMinio(channel.getAvatarUrl());
        String extension = getFileExtension(file.getOriginalFilename());
        String objectKey = "channels/" + channelId + "/avatar" + extension;
        String url = minioStorageService.uploadFile(objectKey, file);
        channel.setAvatarUrl(url);
        channel = channelRepository.save(channel);
        channelEventPublisher.publishChannelUpdatedEvent(ChannelUpdatedEvent.builder()
                .channelId(channel.getId().toString())
                .channelName(channel.getChannelName())
                .handle(channel.getHandle())
                .description(channel.getDescription())
                .avatarUrl(channel.getAvatarUrl())
                .isVerified(channel.getIsVerified())
                .subscriberCount(channel.getSubscriberCount())
                .totalViews(channel.getTotalViews())
                .build());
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
        // Xóa banner cũ trong MinIO nếu có
        deleteOldFileFromMinio(channel.getBannerUrl());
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

    /**
     * Trích xuất objectKey từ URL và xóa file trong MinIO.
     */
    private void deleteOldFileFromMinio(String fileUrl) {
        if (fileUrl == null || fileUrl.isBlank()) return;
        try {
            String bucketName = channelProperties.getMinio().getBucketName();
            int bucketIndex = fileUrl.indexOf("/" + bucketName + "/");
            if (bucketIndex != -1) {
                String objectKey = fileUrl.substring(bucketIndex + bucketName.length() + 2);
                minioStorageService.deleteFile(objectKey);
            }
        } catch (Exception e) {
            log.warn("Failed to delete old file from MinIO: {}", fileUrl, e);
        }
    }
}

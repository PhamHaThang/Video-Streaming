package com.streamingvideo.channel_service.event;

import com.streamingvideo.channel_service.dto.request.CreateChannelRequest;
import com.streamingvideo.channel_service.repository.ChannelRepository;
import com.streamingvideo.channel_service.service.ChannelService;
import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.UserRegisteredEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Consume user.registered event → auto-create default channel for new user.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UserEventConsumer {
    private final ChannelService channelService;
    private final ChannelRepository channelRepository;

    @KafkaListener(topics = KafkaTopics.USER_REGISTERED, groupId = "channel-service-group")
    public void handleUserRegisteredEvent(UserRegisteredEvent event) {
        try {
            UUID userId = event.getUserId();
            String username = event.getUsername();
            String displayName = event.getDisplayName();

            log.info("Received user.registered event for user: {} ({})", username, userId);

            // Check if channel already exists for this user (idempotent)
            if (channelRepository.findByUserId(userId).isPresent()) {
                log.info("Channel already exists for userId={}, skipping", userId);
                return;
            }

            String safeHandle = username.toLowerCase().replaceAll("[^a-z0-9_]", "");
            if (safeHandle.length() < 3) {
                safeHandle += "user";
            }
            if (safeHandle.length() > 49) {
                safeHandle = safeHandle.substring(0, 49);
            }

            // Check if handle already taken, append random suffix if so
            String finalHandle = "@" + safeHandle;
            if (channelRepository.existsByHandle(finalHandle)) {
                int suffix = (int) (Math.random() * 9000) + 1000;
                String newHandle = safeHandle.length() > 45
                        ? safeHandle.substring(0, 45) + suffix
                        : safeHandle + suffix;
                finalHandle = "@" + newHandle;
            }

            String channelName = displayName != null ? displayName : username;

            CreateChannelRequest request = CreateChannelRequest.builder()
                    .channelName(channelName)
                    .handle(finalHandle)
                    .description("Kênh của " + channelName)
                    .build();
            channelService.createChannel(userId, request);
            log.info("Default channel created for user: {} (handle={})", username, finalHandle);
        } catch (Exception e) {
            log.error("Failed to create default channel for event: {}", event, e);
        }
    }

    @KafkaListener(topics = KafkaTopics.USER_DELETED, groupId = "channel-service-group")
    public void handleUserDeletedEvent(com.streamingvideo.common_lib.dto.event.UserDeletedEvent event) {
        try {
            UUID userId = event.getUserId();
            log.info("Received user.deleted event for userId: {}", userId);
            channelService.deleteUserData(userId);
        } catch (Exception e) {
            log.error("Failed to process user.deleted event: {}", event, e);
        }
    }
}

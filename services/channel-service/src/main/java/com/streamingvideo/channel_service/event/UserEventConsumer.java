package com.streamingvideo.channel_service.event;

import com.streamingvideo.channel_service.dto.request.CreateChannelRequest;
import com.streamingvideo.channel_service.service.ChannelService;
import com.streamingvideo.common_lib.constant.KafkaTopics;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;

/**
 * Consume user.registered event → auto-create default channel for new user.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UserEventConsumer {
    private final ChannelService channelService;

    @KafkaListener(topics = KafkaTopics.USER_REGISTERED, groupId = "channel-service-group")
    public void handleUserRegisteredEvent(ConsumerRecord<String, Map<String, Object>> record) {
        Map<String, Object> eventData = record.value();
        UUID userId = UUID.fromString((String) eventData.get("userId"));
        String username = (String) eventData.get("username");

        log.info("Creating default channel for new user: {}", username);
        CreateChannelRequest request = CreateChannelRequest.builder()
                .channelName(username)
                .handle("@" + username.toLowerCase().replaceAll("[^a-z0-9_]", ""))
                .description("Default channel for user " + username)
                .build();
        try {
            channelService.createChannel(userId, request);
            log.info("Default channel created for user: {}", username);
        } catch (Exception e) {
            log.error("Failed to create default channel for user: {}", username, e);
        }
    }
}

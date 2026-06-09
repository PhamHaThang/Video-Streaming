package com.streamingvideo.channel_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.ChannelCreatedEvent;
import com.streamingvideo.common_lib.dto.event.ChannelSubscribedEvent;
import com.streamingvideo.common_lib.dto.event.ChannelUnsubscribedEvent;
import com.streamingvideo.common_lib.dto.event.ChannelUpdatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ChannelEventPublisher {
    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishChannelUpdatedEvent(ChannelUpdatedEvent event) {
        log.info("Publishing ChannelUpdatedEvent for channelId: {}", event.getChannelId());
        kafkaTemplate.send(KafkaTopics.CHANNEL_UPDATED, event).whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to publish ChannelUpdatedEvent for channelId: {}", event.getChannelId(), ex);
            } else {
                log.info("Successfully published ChannelUpdatedEvent for channelId: {}", event.getChannelId());
            }
        });
    }

    public void publishChannelCreatedEvent(ChannelCreatedEvent event) {
        log.info("Publishing ChannelCreatedEvent for channelId: {}", event.getChannelId());
        kafkaTemplate.send(KafkaTopics.CHANNEL_CREATED, event).whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to publish ChannelCreatedEvent for channelId: {}", event.getChannelId(), ex);
            } else {
                log.info("Successfully published ChannelCreatedEvent for channelId: {}", event.getChannelId());
            }
        });
    }

    public void publishSubscribed(ChannelSubscribedEvent event) {
        log.info("Publishing ChannelSubscribedEvent for channelId: {}, subscriberId: {}", event.getChannelId(), event.getSubscriberId());
        kafkaTemplate.send(KafkaTopics.CHANNEL_SUBSCRIBED, event).whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to publish ChannelSubscribedEvent for channelId: {}, subscriberId: {}", event.getChannelId(), event.getSubscriberId(), ex);
            } else {
                log.info("Successfully published ChannelSubscribedEvent for channelId: {}, subscriberId: {}", event.getChannelId(), event.getSubscriberId());
            }
        });
    }

    public void publishUnsubscribed(ChannelUnsubscribedEvent event) {
        log.info("Publishing ChannelUnsubscribedEvent for channelId: {}, subscriberId: {}", event.getChannelId(), event.getSubscriberId());
        kafkaTemplate.send(KafkaTopics.CHANNEL_UNSUBSCRIBED, event).whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to publish ChannelUnsubscribedEvent for channelId: {}, subscriberId: {}", event.getChannelId(), event.getSubscriberId(), ex);
            } else {
                log.info("Successfully published ChannelUnsubscribedEvent for channelId: {}, subscriberId: {}", event.getChannelId(), event.getSubscriberId());
            }
        });
    }
}

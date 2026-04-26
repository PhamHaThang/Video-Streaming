package com.streamingvideo.reaction_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.ReactionChangedEvent;
import com.streamingvideo.common_lib.dto.event.ViewRecordedEvent;
import com.streamingvideo.common_lib.dto.event.WatchProgressEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReactionEventPublisher {
    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishReactionChangedEvent(ReactionChangedEvent event) {
        log.info("Publishing ReactionChangedEvent: {}", event);
        kafkaTemplate.send(KafkaTopics.REACTION_CHANGED, event.getVideoId().toString(), event).whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to publish ReactionChangedEvent: {}", event, ex);
            } else {
                log.info("Successfully published ReactionChangedEvent: {}", event);
            }
        });
    }
    public void publishViewRecordedEvent(ViewRecordedEvent event) {
        log.info("Publishing ViewRecordedEvent: {}", event);
        kafkaTemplate.send(KafkaTopics.VIEW_RECORDED, event.getVideoId().toString(), event).whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to publish ViewRecordedEvent: {}", event, ex);
            } else {
                log.info("Successfully published ViewRecordedEvent: {}", event);
            }
        });
    }
    public void publishWatchProgressEvent(WatchProgressEvent event) {
        log.info("Publishing WatchProgressEvent: {}", event);
        kafkaTemplate.send(KafkaTopics.WATCH_PROGRESS, event.getVideoId().toString(), event).whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to publish WatchProgressEvent: {}", event, ex);
            } else {
                log.info("Successfully published WatchProgressEvent: {}", event);
            }
        });
    }
}

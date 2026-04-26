package com.streamingvideo.comment_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.CommentCreatedEvent;
import com.streamingvideo.common_lib.dto.event.CommentDeletedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class CommentEventPublisher {
    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishCommentCreatedEvent(CommentCreatedEvent event) {
        log.info("Publishing CommentCreatedEvent: {}", event);
        kafkaTemplate.send(KafkaTopics.COMMENT_CREATED, event.getCommentId(), event).whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to publish CommentCreatedEvent: {}", event, ex);
            } else {
                log.info("Successfully published CommentCreatedEvent: {}", event);
            }
        });
    }
    public void publishCommentDeletedEvent(CommentDeletedEvent event) {
        log.info("Publishing CommentDeletedEvent: commentId={}, videoId={}", event.getCommentId(), event.getVideoId());
        kafkaTemplate.send(KafkaTopics.COMMENT_DELETED, event.getCommentId(), event).whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to publish CommentDeletedEvent: commentId={}, videoId={}", event.getCommentId(), event.getVideoId(), ex);
            } else {
                log.info("Successfully published CommentDeletedEvent: commentId={}, videoId={}", event.getCommentId(), event.getVideoId());
            }
        });
    }
}

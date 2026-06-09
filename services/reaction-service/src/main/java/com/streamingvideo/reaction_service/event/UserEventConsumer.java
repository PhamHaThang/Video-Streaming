package com.streamingvideo.reaction_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.UserDeletedEvent;
import com.streamingvideo.reaction_service.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class UserEventConsumer {

    private final CommentReactionRepository commentReactionRepository;
    private final VideoReactionRepository videoReactionRepository;
    private final VideoViewRepository videoViewRepository;
    private final WatchHistoryRepository watchHistoryRepository;
    private final WatchLaterRepository watchLaterRepository;

    @KafkaListener(topics = KafkaTopics.USER_DELETED, groupId = "reaction-service-group")
    @Transactional
    public void handleUserDeletedEvent(UserDeletedEvent event) {
        try {
            UUID userId = event.getUserId();
            log.info("Received USER_DELETED event for userId: {}", userId);

            commentReactionRepository.deleteByUserId(userId);
            videoReactionRepository.deleteByUserId(userId);
            videoViewRepository.deleteByUserId(userId);
            watchHistoryRepository.deleteByUserId(userId);
            watchLaterRepository.deleteByUserId(userId);

            log.info("Successfully deleted reaction data for userId: {}", userId);
        } catch (Exception e) {
            log.error("Failed to process USER_DELETED event: {}", event, e);
        }
    }
}

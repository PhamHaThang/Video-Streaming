package com.streamingvideo.video_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.CommentCreatedEvent;
import com.streamingvideo.common_lib.dto.event.CommentDeletedEvent;
import com.streamingvideo.video_service.repository.VideoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lắng nghe sự kiện comment.created / comment.deleted từ comment-service.
 * Cập nhật commentCount trong Postgres video_db để Dashboard Studio hiển thị đúng.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class CommentEventConsumer {

    private final VideoRepository videoRepository;

    @KafkaListener(topics = KafkaTopics.COMMENT_CREATED, groupId = "video-service-group")
    @Transactional
    public void handleCommentCreated(CommentCreatedEvent event) {
        if (event == null || event.getVideoId() == null) {
            log.warn("Received null or invalid CommentCreatedEvent");
            return;
        }
        // Chỉ tính top-level comments (parentId == null)
        if (event.getParentId() != null) {
            return;
        }
        try {
            videoRepository.updateCommentCount(event.getVideoId(), 1);
            log.info("Incremented commentCount for videoId={}", event.getVideoId());
        } catch (Exception e) {
            log.error("Failed to increment commentCount for videoId={}: {}", event.getVideoId(), e.getMessage(), e);
        }
    }

    @KafkaListener(topics = KafkaTopics.COMMENT_DELETED, groupId = "video-service-group")
    @Transactional
    public void handleCommentDeleted(CommentDeletedEvent event) {
        if (event == null || event.getVideoId() == null) {
            log.warn("Received null or invalid CommentDeletedEvent");
            return;
        }
        try {
            videoRepository.updateCommentCount(event.getVideoId(), -1);
            log.info("Decremented commentCount for videoId={}", event.getVideoId());
        } catch (Exception e) {
            log.error("Failed to decrement commentCount for videoId={}: {}", event.getVideoId(), e.getMessage(), e);
        }
    }
}

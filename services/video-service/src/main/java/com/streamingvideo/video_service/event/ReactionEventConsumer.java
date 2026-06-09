package com.streamingvideo.video_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.ReactionChangedEvent;
import com.streamingvideo.video_service.repository.VideoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lắng nghe sự kiện reaction.changed từ reaction-service.
 * Cập nhật likeCount / dislikeCount trong Postgres video_db để Studio Dashboard hiển thị đúng.
 *
 * Logic delta:
 *   likeDelta    = (current==LIKE ? 1 : 0) - (previous==LIKE ? 1 : 0)
 *   dislikeDelta = (current==DISLIKE ? 1 : 0) - (previous==DISLIKE ? 1 : 0)
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ReactionEventConsumer {

    private final VideoRepository videoRepository;

    @KafkaListener(topics = KafkaTopics.REACTION_CHANGED, groupId = "video-service-group")
    @Transactional
    public void handleReactionChanged(ReactionChangedEvent event) {
        if (event == null || event.getVideoId() == null) {
            log.warn("Received null or invalid ReactionChangedEvent");
            return;
        }

        String current  = event.getReaction()         != null ? event.getReaction()         : "NONE";
        String previous = event.getPreviousReaction()  != null ? event.getPreviousReaction()  : "NONE";

        int likeDelta    = toFlag(current, "LIKE")    - toFlag(previous, "LIKE");
        int dislikeDelta = toFlag(current, "DISLIKE") - toFlag(previous, "DISLIKE");

        try {
            if (likeDelta != 0) {
                videoRepository.updateLikeCount(event.getVideoId(), likeDelta);
                log.info("Updated likeCount for videoId={}: delta={}", event.getVideoId(), likeDelta);
            }
            if (dislikeDelta != 0) {
                videoRepository.updateDislikeCount(event.getVideoId(), dislikeDelta);
                log.info("Updated dislikeCount for videoId={}: delta={}", event.getVideoId(), dislikeDelta);
            }
        } catch (Exception e) {
            log.error("Failed to update like/dislike count for videoId={}: {}", event.getVideoId(), e.getMessage(), e);
        }
    }

    private int toFlag(String reaction, String target) {
        return target.equals(reaction) ? 1 : 0;
    }
}

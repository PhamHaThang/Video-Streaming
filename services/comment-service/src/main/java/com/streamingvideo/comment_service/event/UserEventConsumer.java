package com.streamingvideo.comment_service.event;

import com.mongodb.client.result.UpdateResult;
import com.streamingvideo.comment_service.document.Comment;
import com.streamingvideo.common_lib.constant.KafkaTopics;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class UserEventConsumer {
    private final MongoTemplate mongoTemplate;

    /**
     * Sync user profile changes across all their comments (denormalized data).
     */
    @KafkaListener(topics = KafkaTopics.USER_PROFILE_UPDATED, groupId = "comment-service-group")
    public void handleUserProfileUpdatedEvent(ConsumerRecord<String, Map<String, Object>> record) {
        // Update all comments by this user with the new profile info
        Map<String, Object> event = record.value();
        String userId = event.get("userId").toString();

        Query query = Query.query(Criteria.where("user.userId").is(userId));

        Update update = new Update()
                .set("user.displayName", event.get("displayName"))
                .set("user.avatarUrl", event.get("avatarUrl"));

        UpdateResult result = mongoTemplate.updateMulti(query, update, Comment.class);
        log.info("Updated {} comments for user {}", result.getModifiedCount(), userId);
    }

    /**
     * Soft-delete all comments when a video is deleted.
     */
    @KafkaListener(topics = KafkaTopics.VIDEO_DELETED, groupId = "comment-service-group")
    public void handleVideoDeleted(ConsumerRecord<String, Map<String, Object>> record) {
        String videoId = record.value().get("videoId").toString();
        Query query = Query.query(Criteria.where("videoId").is(videoId));
        Update update = new Update().set("isDeleted", true);
        UpdateResult result = mongoTemplate.updateMulti(query, update, Comment.class);
        log.info("Soft-deleted {} comments for video {}", result.getModifiedCount(), videoId);
    }

    /**
     * Soft-delete all comments when a user is deleted.
     */
    @KafkaListener(topics = KafkaTopics.USER_DELETED, groupId = "comment-service-group")
    public void handleUserDeletedEvent(ConsumerRecord<String, Map<String, Object>> record) {
        Map<String, Object> event = record.value();
        if (!event.containsKey("userId")) {
            log.warn("USER_DELETED event missing userId: {}", event);
            return;
        }
        String userId = event.get("userId").toString();
        Query query = Query.query(Criteria.where("user.userId").is(userId));
        Update update = new Update().set("isDeleted", true);
        UpdateResult result = mongoTemplate.updateMulti(query, update, Comment.class);
        log.info("Soft-deleted {} comments for deleted user {}", result.getModifiedCount(), userId);
    }
}

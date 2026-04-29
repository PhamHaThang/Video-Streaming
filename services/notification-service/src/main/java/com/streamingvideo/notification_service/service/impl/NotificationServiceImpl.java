package com.streamingvideo.notification_service.service.impl;

import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.notification_service.document.ActionData;
import com.streamingvideo.notification_service.document.ActorSnapshot;
import com.streamingvideo.notification_service.document.Notification;
import com.streamingvideo.notification_service.dto.respone.NotificationResponse;
import com.streamingvideo.notification_service.enums.NotificationType;
import com.streamingvideo.notification_service.repository.NotificationPreferenceRepository;
import com.streamingvideo.notification_service.repository.NotificationRepository;
import com.streamingvideo.notification_service.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;


@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {
    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository notificationPreferenceRepository;
    private final MongoTemplate mongoTemplate;

    @Override
    public NotificationResponse createNotification(String recipientId, NotificationType type, String title, String message, String imageUrl, String actionTarget, String actorId, String actorName, String actorAvatar) {
        if (!isNotificationEnabled(recipientId, type)) {
            log.debug("Notification {} disabled for user {}", type, recipientId);
            return null;
        }
        Notification notification = Notification.builder()
                .recipientId(recipientId)
                .type(type).title(title).message(message).imageUrl(imageUrl)
                .action(ActionData.builder()
                        .type("NAVIGATE").target(actionTarget).build())
                .actor(ActorSnapshot.builder()
                        .userId(actorId).displayName(actorName).avatarUrl(actorAvatar).build())
                .build();

        return toResponse(notificationRepository.save(notification));
    }

    @Override
    public PageResponse<NotificationResponse> getNotifications(String userId, Pageable pageable) {
        Page<Notification> page = notificationRepository.findByRecipientIdOrderByCreatedAtDesc(userId, pageable);
        return PageResponse.of(page, this::toResponse);
    }

    @Override
    public long countUnreadNotifications(String userId) {
        return notificationRepository.countByRecipientIdAndIsReadFalse(userId);
    }

    @Override
    public void markAsRead(String notificationId) {
        notificationRepository.findById(notificationId).ifPresent(n -> {
            n.setIsRead(true);
            notificationRepository.save(n);
        });
    }

    @Override
    public void markAllAsRead(String userId) {
        Query query = Query.query(
                Criteria.where("recipientId").is(userId).and("isRead").is(false));
        Update update = new Update().set("isRead", true);
        mongoTemplate.updateMulti(query, update, Notification.class);
    }

    private boolean isNotificationEnabled(String userId, NotificationType type) {
        return notificationPreferenceRepository.findByUserId(userId)
                .map(p -> p.getPreferences().getOrDefault(type.name(), true))
                .orElse(true); // default: enabled
    }

    private NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId()).type(n.getType().name())
                .title(n.getTitle()).message(n.getMessage())
                .imageUrl(n.getImageUrl()).action(n.getAction())
                .actor(n.getActor()).isRead(n.getIsRead())
                .createdAt(n.getCreatedAt())
                .build();
    }
}

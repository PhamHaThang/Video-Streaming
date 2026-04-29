package com.streamingvideo.notification_service.service;

import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.notification_service.dto.respone.NotificationResponse;
import com.streamingvideo.notification_service.enums.NotificationType;
import org.springframework.data.domain.Pageable;

public interface NotificationService {
    public NotificationResponse createNotification(String recipientId, NotificationType type,
                                                   String title, String message, String imageUrl,
                                                   String actionTarget,
                                                   String actorId, String actorName, String actorAvatar);

    public PageResponse<NotificationResponse> getNotifications(String userId, Pageable pageable);

    public long countUnreadNotifications(String userId);

    public void markAsRead(String notificationId);

    public void markAllAsRead(String userId);
}

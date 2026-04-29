package com.streamingvideo.notification_service.service;

import com.streamingvideo.notification_service.dto.respone.NotificationResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

/**
 * Sends real-time notifications via WebSocket (STOMP).
 * <p>Frontend subscribes to: /user/queue/notifications</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WebSocketNotificationSender {

    private final SimpMessagingTemplate messagingTemplate;

    public void sendToUser(String recipientId, NotificationResponse notification) {
        messagingTemplate.convertAndSendToUser(
                recipientId,
                "/queue/notifications",
                notification
        );
        log.debug("WebSocket → sent {} notification to user {}", notification.getType(), recipientId);
    }
}

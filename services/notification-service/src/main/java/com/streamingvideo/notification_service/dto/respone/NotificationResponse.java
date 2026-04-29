package com.streamingvideo.notification_service.dto.respone;

import com.streamingvideo.notification_service.document.ActionData;
import com.streamingvideo.notification_service.document.ActorSnapshot;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class NotificationResponse {
    private String id;
    private String type;
    private String title;
    private String message;
    private String imageUrl;
    private ActionData action;
    private ActorSnapshot actor;
    private Boolean isRead;
    private Instant createdAt;
}

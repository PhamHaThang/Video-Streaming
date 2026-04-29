package com.streamingvideo.notification_service.document;

import com.streamingvideo.notification_service.enums.NotificationType;
import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "notifications")
@CompoundIndexes({
        @CompoundIndex(name = "idx_recipient_created",
                def = "{'recipientId': 1, 'createdAt': -1}"),
        @CompoundIndex(name = "idx_recipient_unread",
                def = "{'recipientId': 1, 'isRead': 1}")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {
    @Id
    private String id;

    private String recipientId;

    private NotificationType type;

    private String title;
    private String message;
    private String imageUrl;

    private ActionData action;
    private ActorSnapshot actor;
    @Builder.Default private Boolean isRead = false;

    @Indexed(expireAfter = "90d") // TTL 90 days
    @Builder.Default
    private Instant createdAt = Instant.now();
}

package com.streamingvideo.notification_service.document;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.Map;

@Document(collection = "notification_preferences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationPreference {

    @Id
    private String id;

    @Indexed(unique = true)
    private String userId;

    /**
     * Map of NotificationType name → enabled (true/false)
     */
    private Map<String, Boolean> preferences;

    @Builder.Default
    private Instant updatedAt = Instant.now();
}

package com.streamingvideo.notification_service.document;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActorSnapshot {
    private String userId;
    private String displayName;
    private String avatarUrl;
}

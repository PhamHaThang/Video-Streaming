package com.streamingvideo.notification_service.document;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActionData {
    private String type;   // e.g. "NAVIGATE"
    private String target; // e.g. "/watch/videoId"
}

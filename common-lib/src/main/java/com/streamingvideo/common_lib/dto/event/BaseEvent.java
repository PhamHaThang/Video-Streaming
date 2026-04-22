package com.streamingvideo.common_lib.dto.event;

import lombok.*;
import lombok.experimental.SuperBuilder;
import java.time.LocalDateTime;

@Data
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
public abstract class BaseEvent {
    private String eventId;
    private String eventType;
    private String source;
    private LocalDateTime timestamp;

    @Builder.Default
    private int version = 1;
}
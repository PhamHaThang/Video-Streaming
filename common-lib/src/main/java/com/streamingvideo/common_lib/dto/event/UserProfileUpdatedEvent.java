package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@EqualsAndHashCode(callSuper = true)
@SuperBuilder
public class UserProfileUpdatedEvent extends BaseEvent {
    private UUID userId;
    private String displayName;
    private String avatarUrl;
    private String bio;
    private LocalDateTime updatedAt;
}
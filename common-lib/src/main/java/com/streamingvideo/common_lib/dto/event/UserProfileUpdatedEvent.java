package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

@Data
@SuperBuilder
public class UserProfileUpdatedEvent extends BaseEvent {
    private UUID userId;
    private String displayName;
    private String avatarUrl;
    private String bio;
}
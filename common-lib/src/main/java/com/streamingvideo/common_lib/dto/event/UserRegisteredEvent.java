package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

@Data
@SuperBuilder
public class UserRegisteredEvent extends BaseEvent {
    private UUID userId;
    private String email;
    private String username;
    private String displayName;
    private String avatarUrl;
}

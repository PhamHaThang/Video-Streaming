package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

@EqualsAndHashCode(callSuper = true)
@Data
@SuperBuilder
@NoArgsConstructor
public class ReactionChangedEvent extends BaseEvent {
    private UUID userId;
    private UUID videoId;
    private String reaction;          // "LIKE", "DISLIKE", "NONE" — result after toggle
    private String previousReaction;  // "LIKE", "DISLIKE", "NONE" — state before toggle (null = no prior reaction)
}
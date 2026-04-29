package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

import java.util.List;
import java.util.UUID;

@EqualsAndHashCode(callSuper = true)
@Data
@SuperBuilder
@NoArgsConstructor
public class CommentCreatedEvent extends BaseEvent {
    private String commentId;         // MongoDB ObjectId
    private UUID videoId;
    private UUID userId;
    private String content;
    private String parentId;          // null for top-level
    private List<String> mentions;
}
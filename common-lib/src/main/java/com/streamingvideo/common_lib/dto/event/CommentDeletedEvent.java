package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.experimental.SuperBuilder;

import java.util.List;
import java.util.UUID;

@EqualsAndHashCode(callSuper = true)
@Data
@SuperBuilder
public class CommentDeletedEvent extends BaseEvent {
    private String commentId;         // MongoDB ObjectId
    private UUID videoId;
    private UUID userId;
}
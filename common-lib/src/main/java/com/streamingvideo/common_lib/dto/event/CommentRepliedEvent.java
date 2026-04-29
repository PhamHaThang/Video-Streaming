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
public class CommentRepliedEvent extends BaseEvent {
    private String commentId;
    private UUID videoId;
    private String parentCommentId;
    private UUID parentAuthorId;
    private UUID replyAuthorId;
    private String replyAuthorName;
    private String replyAuthorAvatar;
    private String replyContent;
}
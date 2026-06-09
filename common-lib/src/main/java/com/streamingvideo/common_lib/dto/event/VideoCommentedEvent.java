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
public class VideoCommentedEvent extends BaseEvent {
    private String commentId;
    private UUID videoId;
    private String videoTitle;
    private UUID videoOwnerId;
    private UUID commenterId;
    private String commenterName;
    private String commenterAvatar;
    private String commentContent;
}

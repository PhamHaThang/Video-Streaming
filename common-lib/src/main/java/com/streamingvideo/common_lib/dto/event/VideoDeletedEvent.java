package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

@Data
@EqualsAndHashCode(callSuper = true)
@SuperBuilder
public class VideoDeletedEvent extends BaseEvent {
    private UUID videoId;
    private UUID userId;
    private UUID channelId;
}
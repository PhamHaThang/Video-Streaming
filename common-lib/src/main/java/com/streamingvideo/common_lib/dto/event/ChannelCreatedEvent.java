package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.experimental.SuperBuilder;

@Data
@SuperBuilder
public class ChannelCreatedEvent extends BaseEvent {
    private String channelId;
    private String userId;
    private String channelName;

}

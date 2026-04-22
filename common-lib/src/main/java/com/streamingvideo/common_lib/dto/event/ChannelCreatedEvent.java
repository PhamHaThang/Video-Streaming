package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.experimental.SuperBuilder;

@EqualsAndHashCode(callSuper = true)
@Data
@SuperBuilder
public class ChannelCreatedEvent extends BaseEvent {
    private String channelId;
    private String userId;
    private String channelName;

}

package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

@Data
@SuperBuilder
public class ChannelSubscribedEvent extends BaseEvent {
    private UUID channelId;
    private UUID subscriberId;
    private String channelName;
    private boolean bellEnabled;
}

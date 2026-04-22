package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

@Data
@SuperBuilder
public class ChannelUnsubscribedEvent extends BaseEvent {
    private UUID channelId;
    private UUID subscriberId;
}
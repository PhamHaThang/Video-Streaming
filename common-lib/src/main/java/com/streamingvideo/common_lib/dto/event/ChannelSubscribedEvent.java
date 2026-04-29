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
public class ChannelSubscribedEvent extends BaseEvent {
    private UUID channelId;
    private UUID ownerId; 
    private UUID subscriberId;
    private String channelName;
    private boolean bellEnabled;
}

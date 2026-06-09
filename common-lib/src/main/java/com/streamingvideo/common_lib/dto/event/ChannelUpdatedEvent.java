package com.streamingvideo.common_lib.dto.event;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

@Data
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class ChannelUpdatedEvent extends BaseEvent {
    private String channelId;
    private String channelName;
    private String handle;
    private String description;
    private String avatarUrl;
    private Boolean isVerified;
    private Long subscriberCount;
    private Long totalViews;
}

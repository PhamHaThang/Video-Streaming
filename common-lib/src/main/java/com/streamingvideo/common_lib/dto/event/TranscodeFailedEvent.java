package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

@Data
@SuperBuilder

public class TranscodeFailedEvent extends BaseEvent {
    private UUID videoId;
    private String errorMessage;
    private String errorCode;
}
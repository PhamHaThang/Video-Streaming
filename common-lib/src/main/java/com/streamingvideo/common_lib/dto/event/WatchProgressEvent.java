package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

@Data
@SuperBuilder
@NoArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class WatchProgressEvent extends BaseEvent {
    private UUID userId;
    private UUID videoId;
    private int watchDuration;        // seconds
    private int totalDuration;
    private double watchPercent;      // 0.0 - 100.0
}
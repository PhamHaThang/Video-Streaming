package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.experimental.SuperBuilder;

import java.util.List;
import java.util.UUID;

@EqualsAndHashCode(callSuper = true)
@Data
@SuperBuilder
public class TranscodeCompletedEvent extends BaseEvent {
    private UUID videoId;
    private String hlsKey; // MinIO key prefix
    private String thumbnailKey; // MinIO key for thumbnail
    private int duration; // seconds
    private String resolution; // "1080p"
    private List<String> profiles; // ["360p","480p","720p","1080p"]
}
package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

@Data
@SuperBuilder
@EqualsAndHashCode(callSuper = true)
public class VideoUploadedEvent extends BaseEvent {
    private UUID videoId;
    private UUID userId;
    private UUID channelId;
    private String title;
    private String rawFileKey;       // MinIO key
    private long fileSize;           // bytes
    private String contentType;      // "video/mp4"
}
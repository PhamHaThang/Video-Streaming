package com.streamingvideo.common_lib.dto.event;

import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

// ═══ video.metadata.updated ═══
@Data
@SuperBuilder
@EqualsAndHashCode(callSuper = true)
public class VideoMetadataUpdatedEvent extends BaseEvent {
    private UUID videoId;
    private String title;
    private String description;
    private String category;
    private List<String> tags;
    private UUID channelId;
    private String channelName;
    private int duration;
    private long viewCount;
    private int likeCount;
    private LocalDateTime publishedAt;
}
package com.streamingvideo.common_lib.dto.event;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

// ═══ video.metadata.updated ═══
@Data
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class VideoMetadataUpdatedEvent extends BaseEvent {
    private UUID videoId;
    private String title;
    private String description;
    private String slug;
    private String category;
    private List<String> tags;
    private UUID channelId;
    private String channelName;
    private String channelAvatarUrl;
    private String thumbnailUrl;
    private int duration;
    private long viewCount;
    private int likeCount;
    private LocalDateTime publishedAt;
}
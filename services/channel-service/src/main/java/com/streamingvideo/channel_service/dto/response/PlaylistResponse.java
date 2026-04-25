package com.streamingvideo.channel_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlaylistResponse {
    private UUID playlistId;
    private UUID channelId;
    private String title;
    private String description;
    private String visibility;
    private Integer videoCount;
    private String thumbnailUrl;
    private LocalDateTime createdAt;
}


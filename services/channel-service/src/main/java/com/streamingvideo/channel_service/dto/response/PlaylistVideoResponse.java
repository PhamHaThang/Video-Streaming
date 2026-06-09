package com.streamingvideo.channel_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlaylistVideoResponse {
    private UUID videoId;
    private Integer position;
    private Instant addedAt;
}

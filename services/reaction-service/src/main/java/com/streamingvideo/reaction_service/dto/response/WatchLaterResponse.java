package com.streamingvideo.reaction_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class WatchLaterResponse {
    private UUID userId;
    private UUID videoId;
    private LocalDateTime addedAt = LocalDateTime.now();
}

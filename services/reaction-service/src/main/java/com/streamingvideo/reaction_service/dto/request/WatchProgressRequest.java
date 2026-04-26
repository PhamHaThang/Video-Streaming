package com.streamingvideo.reaction_service.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class WatchProgressRequest {
    @NotNull(message = "User ID không được null")
    private UUID videoId;

    private int watchDuration;   // seconds watched
    private int totalDuration;   // total video duration
    private int lastPosition;    // resume position in seconds
}

package com.streamingvideo.video_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoStreamResponse {
    private UUID videoId;
    private String title;
    private String hlsUrl;
    private String thumbnailUrl;
    private Integer duration;
    private String resolution;
}

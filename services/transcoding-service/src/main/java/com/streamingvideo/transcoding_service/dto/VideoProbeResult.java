package com.streamingvideo.transcoding_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * FFprobe output — video file metadata.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoProbeResult {
    private int width;
    private int height;
    private int duration; // seconds
    private String codec; // "h264"
    private long bitrate; // bps
    private double fps;
}

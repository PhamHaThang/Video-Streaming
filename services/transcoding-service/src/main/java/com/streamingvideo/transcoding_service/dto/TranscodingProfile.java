package com.streamingvideo.transcoding_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Transcoding profile chứa thông số cho mỗi output resolution.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TranscodingProfile {
    private String name;
    private int width;
    private int height;
    private String bitrate;       // "800k", "2800k"
    private String maxRate;       // "960k", "3360k"
    private String bufSize;       // "1600k", "5600k"
    private String audioBitrate;  // "96k", "128k"
    private int crf;              // Constant Rate Factor (quality)
}

package com.streamingvideo.transcoding_service.config;

import com.streamingvideo.transcoding_service.dto.TranscodingProfile;
import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@Data
@ConfigurationProperties(prefix = "app.transcoding")
public class TranscodingProperties {
    private String tempDir = "/tmp/transcode";
    private String ffmpegPath = "ffmpeg";
    private String ffprobePath = "ffprobe";

    private List<TranscodingProfile> profiles;

    private int segmentDuration = 10;
    private int maxConcurrentJobs = 2;
    private int maxTranscodeTimeMinutes = 120;

    private Minio minio = new Minio();

    @Data
    public static class Minio {
        private String endpoint = "http://localhost:9000";
        private String accessKey = "minioadmin";
        private String secretKey = "minioadmin";
        private String rawBucket = "video-raw";
        private String hlsBucket = "video-hls";
        private String thumbnailBucket = "video-thumbnails";
    }
}

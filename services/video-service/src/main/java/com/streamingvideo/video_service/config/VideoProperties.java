package com.streamingvideo.video_service.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@Data
@ConfigurationProperties(prefix = "app")
public class VideoProperties {
    private Minio minio = new Minio();
    private Video video = new Video();

    @Data
    public static class Minio {
        private String endpoint;
        private String publicEndpoint;
        private String accessKey;
        private String secretKey;
        private String rawBucket;
        private String hlsBucket;
        private String thumbnailBucket;
    }

    @Data
    public static class Video {
        private int maxUploadSizeGb = 10;
        private List<String> allowedTypes;
        private int chunkSizeMb = 10;
        private int thumbnailWidth = 640;
        private int thumbnailHeight = 360;
    }
}

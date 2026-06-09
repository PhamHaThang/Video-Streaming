package com.streamingvideo.channel_service.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "app")
public class ChannelProperties {
    private Minio minio = new Minio();

    @Data
    public static class Minio {
        private String endpoint;
        private String publicEndpoint;
        private String accessKey;
        private String secretKey;
        private String bucketName;
    }
}

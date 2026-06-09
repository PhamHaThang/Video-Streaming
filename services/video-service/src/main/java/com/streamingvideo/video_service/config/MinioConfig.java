package com.streamingvideo.video_service.config;

import io.minio.MinioClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class MinioConfig {
    private final VideoProperties videoProperties;

    /**
     * Internal MinioClient — uses Docker-internal endpoint (e.g. http://minio:9000).
     * Used for upload, download, delete operations within Docker network.
     */
    @Bean
    @Primary
    public MinioClient minioClient() {
        return MinioClient.builder()
                .endpoint(videoProperties.getMinio().getEndpoint())
                .credentials(
                        videoProperties.getMinio().getAccessKey(),
                        videoProperties.getMinio().getSecretKey())
                .build();
    }

    /**
     * Public MinioClient — uses browser-accessible endpoint (e.g. http://localhost:9000).
     * Used ONLY for generating presigned URLs that the browser can access.
     * Region is set to "us-east-1" to prevent the SDK from making a network call
     * to auto-detect the region (which would fail since localhost is unreachable from Docker).
     */
    @Bean
    @Qualifier("publicMinioClient")
    public MinioClient publicMinioClient() {
        String publicEndpoint = videoProperties.getMinio().getPublicEndpoint();
        if (publicEndpoint == null || publicEndpoint.isBlank()) {
            publicEndpoint = videoProperties.getMinio().getEndpoint();
        }
        return MinioClient.builder()
                .endpoint(publicEndpoint)
                .credentials(
                        videoProperties.getMinio().getAccessKey(),
                        videoProperties.getMinio().getSecretKey())
                .region("us-east-1")
                .build();
    }
}

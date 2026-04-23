package com.streamingvideo.video_service.config;

import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class MinioConfig {
    private final VideoProperties videoProperties;

    @Bean
    public MinioClient minioClient() {
        return MinioClient.builder()
                .endpoint(videoProperties.getMinio().getEndpoint())
                .credentials(
                        videoProperties.getMinio().getAccessKey(),
                        videoProperties.getMinio().getSecretKey())
                .build();
    }
}

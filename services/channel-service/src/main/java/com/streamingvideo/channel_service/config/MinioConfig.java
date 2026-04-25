package com.streamingvideo.channel_service.config;

import io.minio.MinioClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class MinioConfig {
    private final AppProperties appProperties;

    @Bean
    public MinioClient minioClient() {
        return MinioClient.builder()
                .endpoint(appProperties.getMinio().getEndpoint())
                .credentials(
                        appProperties.getMinio().getAccessKey(),
                        appProperties.getMinio().getSecretKey())
                .build();
    }
}

package com.streamingvideo.transcoding_service.config;

import io.minio.MinioClient;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@RequiredArgsConstructor
public class MinioConfig {
    private final TranscodingProperties transcodingProperties;

    @Bean
    public MinioClient minioClient() {
        return MinioClient.builder()
                .endpoint(transcodingProperties.getMinio().getEndpoint())
                .credentials(transcodingProperties.getMinio().getAccessKey(), transcodingProperties.getMinio().getSecretKey())
                .build();
    }
}

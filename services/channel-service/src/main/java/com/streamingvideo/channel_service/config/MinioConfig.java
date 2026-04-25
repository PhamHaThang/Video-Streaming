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
    private final ChannelProperties channelProperties;

    @Bean
    public MinioClient minioClient() {
        return MinioClient.builder()
                .endpoint(channelProperties.getMinio().getEndpoint())
                .credentials(
                        channelProperties.getMinio().getAccessKey(),
                        channelProperties.getMinio().getSecretKey())
                .build();
    }
}

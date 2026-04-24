package com.streamingvideo.transcoding_service;

import com.streamingvideo.transcoding_service.config.TranscodingProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.retry.annotation.EnableRetry;

@SpringBootApplication
@EnableRetry
@EnableConfigurationProperties(TranscodingProperties.class)
public class TranscodingServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(TranscodingServiceApplication.class, args);
    }
}
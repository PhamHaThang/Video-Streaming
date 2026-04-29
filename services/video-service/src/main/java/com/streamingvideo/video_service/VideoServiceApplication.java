package com.streamingvideo.video_service;

import com.streamingvideo.common_lib.exception.GlobalExceptionHandler;
import com.streamingvideo.video_service.config.VideoProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Import;

import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableConfigurationProperties(VideoProperties.class)
@Import(GlobalExceptionHandler.class)
@EnableFeignClients
public class VideoServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(VideoServiceApplication.class, args);
    }

}

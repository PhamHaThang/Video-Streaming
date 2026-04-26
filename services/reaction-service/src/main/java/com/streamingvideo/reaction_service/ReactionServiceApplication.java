package com.streamingvideo.reaction_service;

import com.streamingvideo.common_lib.exception.GlobalExceptionHandler;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Import;

@SpringBootApplication
@Import(GlobalExceptionHandler.class)
public class ReactionServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(ReactionServiceApplication.class, args);
    }

}

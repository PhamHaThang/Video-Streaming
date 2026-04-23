package com.streamingvideo.user_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TokenResponse {
    private UUID userId;
    private String username;
    private String email;
    private String displayName;
    private String bio;
    private String avatarUrl;
    private String role;
    private Boolean emailVerified;
    private LocalDateTime createdAt;
}

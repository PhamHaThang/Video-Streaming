package com.streamingvideo.user_service.service;

import com.streamingvideo.user_service.dto.response.AuthResponse;
import com.streamingvideo.user_service.entity.User;

import java.util.UUID;

public interface TokenService {
    AuthResponse createTokenPair(User user);

    AuthResponse refreshAccessToken(String refreshToken);

    void revokeAllTokens(UUID userId);
}

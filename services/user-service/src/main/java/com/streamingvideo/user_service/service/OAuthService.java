package com.streamingvideo.user_service.service;

import com.streamingvideo.user_service.dto.response.AuthResponse;

public interface OAuthService {
    AuthResponse loginWithGoogle(String authorizationCode);
    AuthResponse loginWithGitHub(String authorizationCode);
}

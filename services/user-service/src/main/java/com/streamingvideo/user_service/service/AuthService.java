package com.streamingvideo.user_service.service;

import com.streamingvideo.user_service.dto.request.*;
import com.streamingvideo.user_service.dto.response.AuthResponse;

import java.util.UUID;

public interface AuthService {
    AuthResponse register(RegisterRequest registerRequest);

    AuthResponse login(LoginRequest loginRequest);

    AuthResponse refreshToken(RefreshTokenRequest refreshTokenRequest);

    void logout(UUID userId);

    void forgotPassword(ForgotPasswordRequest forgotPasswordRequest);

    void resetPassword(ResetPasswordRequest resetPasswordRequest);

    void verifyEmail(String token);

    void requestVerificationEmail(UUID userId);
}

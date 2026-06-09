package com.streamingvideo.user_service.controller;

import com.streamingvideo.common_lib.constant.AppHeaders;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.user_service.dto.request.*;
import com.streamingvideo.user_service.dto.response.AuthResponse;
import com.streamingvideo.user_service.service.AuthService;
import com.streamingvideo.user_service.service.OAuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final OAuthService oAuthService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse
                        .created("Đăng ký thành công", authService.register(request)));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đăng nhập thành công", authService.login(request)));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refreshToken(@Valid @RequestBody RefreshTokenRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Token refreshed thành công", authService.refreshToken(request)));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @RequestHeader(value = AppHeaders.X_USER_ID, required = false) String userId) {
        if (userId != null && !userId.isBlank()) {
            authService.logout(UUID.fromString(userId));
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        authService.forgotPassword(request);
        return ResponseEntity.ok(ApiResponse.success("OTP đã được gửi qua email: " + request.getEmail(), null));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.success("Mật khẩu đã được đặt lại", null));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<ApiResponse<Void>> verifyEmail(@RequestParam String token) {
        authService.verifyEmail(token);
        return ResponseEntity.ok(ApiResponse.success("Email đã được xác thực", null));
    }

    @PostMapping("/request-verification-email")
    public ResponseEntity<ApiResponse<Void>> requestVerificationEmail(
            @RequestHeader(AppHeaders.X_USER_ID) String userId) {
        authService.requestVerificationEmail(UUID.fromString(userId));
        return ResponseEntity.ok(ApiResponse.success("Email xác thực đã được gửi", null));
    }

    @PostMapping("/oauth2/google")
    public ResponseEntity<ApiResponse<AuthResponse>> loginWithGoogle(@RequestParam String authorizationCode) {
        return ResponseEntity.ok(
                ApiResponse.success("Đăng nhập bằng Google thành công", oAuthService.loginWithGoogle(authorizationCode)));
    }

    @PostMapping("/oauth2/github")
    public ResponseEntity<ApiResponse<AuthResponse>> loginWithGithub(@RequestParam String authorizationCode) {
        return ResponseEntity.ok(
                ApiResponse.success("Đăng nhập bằng Github thành công", oAuthService.loginWithGitHub(authorizationCode)));
    }
}

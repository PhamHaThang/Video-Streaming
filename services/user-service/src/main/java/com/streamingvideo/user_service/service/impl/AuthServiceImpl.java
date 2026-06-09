package com.streamingvideo.user_service.service.impl;

import com.streamingvideo.common_lib.dto.event.EmailVerificationRequestedEvent;
import com.streamingvideo.common_lib.dto.event.PasswordResetRequestedEvent;
import com.streamingvideo.common_lib.dto.event.UserRegisteredEvent;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.user_service.dto.request.*;
import com.streamingvideo.user_service.dto.response.AuthResponse;
import com.streamingvideo.user_service.entity.EmailVerificationToken;
import com.streamingvideo.user_service.entity.PasswordResetToken;
import com.streamingvideo.user_service.entity.User;
import com.streamingvideo.user_service.entity.enums.AuthProvider;
import com.streamingvideo.user_service.entity.enums.UserRole;
import com.streamingvideo.user_service.entity.enums.UserStatus;
import com.streamingvideo.user_service.event.UserEventPublisher;
import com.streamingvideo.user_service.repository.EmailVerificationTokenRepository;
import com.streamingvideo.user_service.repository.PasswordResetTokenRepository;
import com.streamingvideo.user_service.repository.UserRepository;
import com.streamingvideo.user_service.service.AuthService;
import com.streamingvideo.user_service.service.TokenService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {
    private final UserRepository userRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final EmailVerificationTokenRepository emailVerificationTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final UserEventPublisher userEventPublisher;

    @Override
    public AuthResponse register(RegisterRequest registerRequest) {
        // 1. Kiem tra trung lap
        if (userRepository.existsByUsername(registerRequest.getUsername())) {
            throw new AppException(ErrorCode.USER_EXISTED);
        }
        if (userRepository.existsByEmail(registerRequest.getEmail())) {
            throw new AppException(ErrorCode.EMAIL_EXISTED);
        }
        // 2. Tao User Entity
        User user = User.builder()
                .username(registerRequest.getUsername())
                .email(registerRequest.getEmail())
                .passwordHash(passwordEncoder.encode(registerRequest.getPassword()))
                .displayName(registerRequest.getDisplayName())
                .authProvider(AuthProvider.LOCAL)
                .status(UserStatus.ACTIVE)
                .roles(Set.of(UserRole.USER))
                .build();
        user = userRepository.save(user);

        // 3. Publish Kafka event
        userEventPublisher.publishUserRegistered(UserRegisteredEvent.builder()
                .userId(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .displayName(user.getDisplayName())
                .createdAt(user.getCreatedAt())
                .build());

        // 4. Tạo JWT pair
        log.info("User registered successfully: {}", user.getUsername());
        return tokenService.createTokenPair(user);
    }

    @Override
    @Transactional
    public AuthResponse login(LoginRequest loginRequest) {
        User user = userRepository.findByEmail(loginRequest.getEmail())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        if (user.getStatus() == UserStatus.BANNED) {
            throw new AppException(ErrorCode.ACCOUNT_DISABLED);
        }
        if (!passwordEncoder.matches(loginRequest.getPassword(), user.getPasswordHash())) {
            throw new AppException(ErrorCode.INVALID_PASSWORD);
        }
        user.setLastLoginAt(LocalDateTime.now());
        user = userRepository.save(user);
        return tokenService.createTokenPair(user);
    }

    @Override
    public AuthResponse refreshToken(RefreshTokenRequest refreshTokenRequest) {
        return tokenService.refreshAccessToken(refreshTokenRequest.getRefreshToken());
    }

    @Override
    @Transactional
    public void logout(UUID userId) {
        tokenService.revokeAllTokens(userId);
        log.info("User logged out, all tokens revoked: {}", userId);
    }

    @Override
    @Transactional
    public void forgotPassword(ForgotPasswordRequest forgotPasswordRequest) {
        User user = userRepository.findByEmail(forgotPasswordRequest.getEmail())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        // Tao OTP 6 so
        String otp = String.format("%06d", new java.security.SecureRandom().nextInt(999999));

        PasswordResetToken resetToken = PasswordResetToken.builder()
                .user(user)
                .otp(otp)
                .expiresAt(LocalDateTime.now().plusMinutes(15))
                .build();
        passwordResetTokenRepository.save(resetToken);
        // Publish password reset event (Notification Service sẽ gửi OTP email)
        userEventPublisher.publishPasswordResetRequested(
                PasswordResetRequestedEvent.builder()
                        .email(user.getEmail())
                        .otp(otp)
                        .displayName(user.getDisplayName())
                        .build());
        log.info("Password reset OTP sent to: {}", forgotPasswordRequest.getEmail());
    }

    @Override
    @Transactional
    public void resetPassword(ResetPasswordRequest resetPasswordRequest) {
        PasswordResetToken resetToken = passwordResetTokenRepository
                .findValidToken(resetPasswordRequest.getEmail(), resetPasswordRequest.getOtp())
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_OTP));
        User user = resetToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(resetPasswordRequest.getNewPassword()));
        user = userRepository.save(user);
        resetToken.setUser(user);
        passwordResetTokenRepository.save(resetToken);

        tokenService.revokeAllTokens(user.getId());
        log.info("Password reset successfully for: {}", resetPasswordRequest.getEmail());

    }

    @Override
    @Transactional
    public void verifyEmail(String token) {
        EmailVerificationToken verificationToken = emailVerificationTokenRepository.findByToken(token)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_EMAIL_TOKEN));
        if (!verificationToken.isValid()) {
            throw new AppException(ErrorCode.INVALID_EMAIL_TOKEN);
        }
        User user = verificationToken.getUser();
        user.setEmailVerified(true);
        user = userRepository.save(user);
        verificationToken.setUser(user);
        emailVerificationTokenRepository.save(verificationToken);
        log.info("Email verified for user: {}", user.getEmail());
    }

    @Override
    @Transactional
    public void requestVerificationEmail(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        if (user.getEmailVerified()) {
            throw new AppException(ErrorCode.EMAIL_ALREADY_VERIFIED);
        }

        // Xoa token cu (neu co)
        emailVerificationTokenRepository.deleteByUser(user);

        // Tao token moi
        EmailVerificationToken verificationToken = EmailVerificationToken.builder()
                .user(user)
                .token(UUID.randomUUID().toString())
                .expiresAt(LocalDateTime.now().plusHours(24))
                .build();
        emailVerificationTokenRepository.save(verificationToken);

        // Publish email verification event
        userEventPublisher.publishEmailVerificationRequested(
                EmailVerificationRequestedEvent.builder()
                        .email(user.getEmail())
                        .token(verificationToken.getToken())
                        .displayName(user.getDisplayName())
                        .build());

        log.info("Verification email requested for user: {}", user.getEmail());
    }
}

package com.streamingvideo.user_service.service.impl;

import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.user_service.config.AppProperties;
import com.streamingvideo.user_service.dto.response.AuthResponse;
import com.streamingvideo.user_service.entity.RefreshToken;
import com.streamingvideo.user_service.entity.User;
import com.streamingvideo.user_service.mapper.UserMapper;
import com.streamingvideo.user_service.repository.RefreshTokenRepository;
import com.streamingvideo.user_service.security.JwtTokenProvider;
import com.streamingvideo.user_service.service.TokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TokenServiceImpl implements TokenService {
    private final JwtTokenProvider jwtTokenProvider;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AppProperties appProperties;

    @Override
    @Transactional
    public AuthResponse createTokenPair(User user) {
        String accessToken = jwtTokenProvider.generateAccessToken(user);
        String refreshTokenStr = jwtTokenProvider.generateRefreshToken(user);

        RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .token(refreshTokenStr)
                .expiresAt(LocalDateTime.now().plusSeconds(
                        appProperties.getJwt().getRefreshTokenExpirationMs() / 1000
                ))
                .build();
        refreshTokenRepository.save(refreshToken);
        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshTokenStr)
                .expiresIn(appProperties.getJwt().getAccessTokenExpirationMs() / 1000)
                .user(UserMapper.toUserResponse(user))
                .build();
    }

    @Override
    @Transactional
    public AuthResponse refreshAccessToken(String refreshTokenStr) {
        RefreshToken refreshToken = refreshTokenRepository.findByToken(refreshTokenStr)
                .orElseThrow(() -> new AppException(ErrorCode.EXPIRED_TOKEN));
        if (!refreshToken.isUsable()) {
            throw new AppException(ErrorCode.INVALID_REFRESH_TOKEN);
        }
        User user = refreshToken.getUser();
        // Revoke refresh token cu, tao token moi
        refreshToken.setRevoked(true);
        refreshTokenRepository.save(refreshToken);

        return createTokenPair(user);
    }

    @Override
    @Transactional
    public void revokeAllTokens(UUID userId) {
        refreshTokenRepository.revokeAllByUserId(userId);
    }
}

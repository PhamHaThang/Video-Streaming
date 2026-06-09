package com.streamingvideo.user_service.service.impl;

import com.streamingvideo.user_service.config.AppProperties;
import com.streamingvideo.user_service.dto.response.AuthResponse;
import com.streamingvideo.user_service.entity.User;
import com.streamingvideo.user_service.entity.enums.AuthProvider;
import com.streamingvideo.user_service.entity.enums.UserRole;
import com.streamingvideo.user_service.entity.enums.UserStatus;
import com.streamingvideo.user_service.repository.RefreshTokenRepository;
import com.streamingvideo.user_service.repository.UserRepository;
import com.streamingvideo.user_service.service.OAuthService;
import com.streamingvideo.user_service.service.TokenService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class OAuthServiceImpl implements OAuthService {
    private final UserRepository userRepository;
    private final TokenService tokenService;
    private final AppProperties appProperties;
    private final WebClient webClient;

    @Override
    @Transactional
    public AuthResponse loginWithGoogle(String authorizationCode) {
        // 1. Exchange code -> access token
        Map<String, Object> tokenResponse = webClient.post()
                .uri("https://oauth2.googleapis.com/token")
                .bodyValue(Map.of(
                        "code", authorizationCode,
                        "client_id", appProperties.getOauth2().getGoogle().getClientId(),
                        "client_secret", appProperties.getOauth2().getGoogle().getClientSecret(),
                        "redirect_uri", appProperties.getOauth2().getGoogle().getRedirectUri(),
                        "grant_type", "authorization_code"
                ))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {
                })
                .block();
        String accessToken = (String) tokenResponse.get("access_token");

        // 2. Get user info from Google
        Map<String, Object> userInfo = webClient.get()
                .uri("https://www.googleapis.com/oauth2/v2/userinfo")
                .header("Authorization", "Bearer " + accessToken)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {
                })
                .block();
        String googleId = (String) userInfo.get("id");
        String email = (String) userInfo.get("email");
        String name = (String) userInfo.get("name");
        String picture = (String) userInfo.get("picture");
        // 3. Find or create user
        User user = userRepository.findByEmail(email)
                .map(existingUser -> {
                    if (existingUser.getAuthProvider() == AuthProvider.LOCAL) {
                        existingUser.setAuthProvider(AuthProvider.GOOGLE);
                        existingUser.setProviderId(googleId);
                    }
                    existingUser.setLastLoginAt(LocalDateTime.now());
                    return userRepository.save(existingUser);
                })
                .orElseGet(() -> {
                    User newUser = User.builder()
                            .email(email)
                            .username(generateUsername(email))
                            .displayName(name)
                            .avatarUrl(picture)
                            .authProvider(AuthProvider.GOOGLE)
                            .providerId(googleId)
                            .emailVerified(true)
                            .status(UserStatus.ACTIVE)
                            .roles(Set.of(UserRole.USER))
                            .lastLoginAt(LocalDateTime.now())
                            .build();
                    return userRepository.save(newUser);
                });
        log.info("Google OAuth2 login successful: userId={}, email={}", user.getId(), email);
        return tokenService.createTokenPair(user);
    }

    @Override
    public AuthResponse loginWithGitHub(String authorizationCode) {
        // 1. Exchange code -> access token
        Map<String, Object> tokenResponse = webClient.post()
                .uri("https://github.com/login/oauth/access_token")
                .header("Accept", "application/json")
                .bodyValue(Map.of(
                        "code", authorizationCode,
                        "client_id", appProperties.getOauth2().getGithub().getClientId(),
                        "client_secret", appProperties.getOauth2().getGithub().getClientSecret(),
                        "redirect_uri", appProperties.getOauth2().getGithub().getRedirectUri()
                        ))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {
                })
                .block();
        String accessToken = (String) tokenResponse.get("access_token");

        // 2. Get user info from Github
        Map<String, Object> userInfo = webClient.get()
                .uri("https://api.github.com/user")
                .header("Authorization", "Bearer " + accessToken)
                .header("Accept", "application/vnd.github.v3+json")
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {
                })
                .block();
        String githubId = String.valueOf(userInfo.get("id"));
        String email = (String) userInfo.get("email");
        String name = (String) userInfo.get("name");
        String login = (String) userInfo.get("login");
        String avatarUrl = (String) userInfo.get("avatar_url");
        // 3.  GitHub may not return email → call /user/emails API
        if(email == null){
            List<Map<String, Object>> emails = webClient.get()
                    .uri("https://api.github.com/user/emails")
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Accept", "application/vnd.github.v3+json")
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {})
                    .block();

            email = emails.stream()
                    .filter(e -> Boolean.TRUE.equals(e.get("primary")))
                    .map(e -> (String) e.get("email"))
                    .findFirst()
                    .orElseThrow(() -> new RuntimeException(
                            "Không thể lấy email từ GitHub. Vui lòng cấp quyền email."));
        }
        // 4. Find or create user
        final String finalEmail = email;
        User user = userRepository.findByEmail(finalEmail)
                .map(existingUser -> {
                    if (existingUser.getAuthProvider() == AuthProvider.LOCAL) {
                        existingUser.setAuthProvider(AuthProvider.GITHUB);
                        existingUser.setProviderId(githubId);
                    }
                    existingUser.setLastLoginAt(LocalDateTime.now());
                    return userRepository.save(existingUser);
                })
                .orElseGet(() -> {
                    User newUser = User.builder()
                            .email(finalEmail)
                            .username(login != null ? login : generateUsername(finalEmail))
                            .displayName(name != null ? name : login)
                            .avatarUrl(avatarUrl)
                            .authProvider(AuthProvider.GITHUB)
                            .providerId(githubId)
                            .emailVerified(true)
                            .status(UserStatus.ACTIVE)
                            .roles(Set.of(UserRole.USER))
                            .lastLoginAt(LocalDateTime.now())
                            .build();
                    return userRepository.save(newUser);
                });
        log.info("GitHub OAuth2 login successful: userId={}, email={}", user.getId(), email);
        return tokenService.createTokenPair(user);
    }
    // === Helper ===

    /**
     * Generate username from email
     * If exist -> add suffix
     */
    private String generateUsername(String email) {
        String base = email.split("@")[0].replaceAll("[^a-zA-Z0-9_]", "");
        String username = base;
        int suffix = 1;
        while (userRepository.existsByUsername(username)) {
            username = base + suffix++;
        }
        return username;
    }
}

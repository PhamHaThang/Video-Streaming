package com.streamingvideo.user_service.config;

import com.streamingvideo.common_lib.dto.event.UserRegisteredEvent;
import com.streamingvideo.user_service.entity.User;
import com.streamingvideo.user_service.entity.enums.AuthProvider;
import com.streamingvideo.user_service.entity.enums.UserRole;
import com.streamingvideo.user_service.entity.enums.UserStatus;
import com.streamingvideo.user_service.event.UserEventPublisher;
import com.streamingvideo.user_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Set;

/**
 * Seeds the database with initial user accounts on first startup.
 * <p>
 * Default accounts:
 * <ul>
 * <li><b>admin@gmail.com</b> / 123456 — ADMIN + USER roles</li>
 * <li><b>user@gmail.com</b> / 123456 — USER role</li>
 * </ul>
 * <p>
 * Seeding is idempotent — existing accounts (matched by email) are skipped.
 * After creating a new user, a Kafka {@code user.registered} event is published
 * so that downstream services (channel-service, search-service, etc.) can
 * react.
 */
@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

        private final UserRepository userRepository;
        private final PasswordEncoder passwordEncoder;
        private final UserEventPublisher userEventPublisher;

        @Override
        @Transactional
        public void run(String... args) {
                log.info("=== Data Seeder: Checking seed data ===");

                // ── Admin account ──
                createUserIfNotExists(
                                "admin",
                                "admin@gmail.com",
                                "HThang@0803",
                                "Admin Xemi",
                                "Quản trị viên hệ thống Xemi",
                                Set.of(UserRole.ADMIN, UserRole.USER));

                // ── Creator account (USER role) ──
                createUserIfNotExists(
                                "hathang",
                                "hathang2004@gmail.com",
                                "HThang@0803",
                                "Hà Thắng",
                                "Kênh công nghệ và đánh giá sản phẩm",
                                Set.of(UserRole.USER));

                log.info("=== Data Seeder: Completed ===");
        }

        private void createUserIfNotExists(
                        String username, String email, String password,
                        String displayName, String bio, Set<UserRole> roles) {
                if (userRepository.existsByEmail(email)) {
                        log.debug("Seed user already exists: {}", email);
                        return;
                }
                User user = User.builder()
                                .username(username)
                                .email(email)
                                .passwordHash(passwordEncoder.encode(password))
                                .displayName(displayName)
                                .bio(bio)
                                .authProvider(AuthProvider.LOCAL)
                                .status(UserStatus.ACTIVE)
                                .emailVerified(true)
                                .roles(roles)
                                .build();
                user = userRepository.save(user);
                log.info("Seed user created: {} ({}) — roles: {}", username, email, roles);

                // Publish Kafka event so downstream services (channel-service, etc.)
                // can auto-create associated resources (channels, search index, etc.)
                try {
                        UserRegisteredEvent event = UserRegisteredEvent.builder()
                                        .userId(user.getId())
                                        .email(user.getEmail())
                                        .username(user.getUsername())
                                        .displayName(user.getDisplayName())
                                        .avatarUrl(user.getAvatarUrl())
                                        .createdAt(LocalDateTime.now())
                                        .build();
                        userEventPublisher.publishUserRegistered(event);
                        log.info("Published user.registered event for seed user: {}", email);
                } catch (Exception e) {
                        // Non-fatal: channel will be created on first Studio access
                        log.warn("Failed to publish user.registered event for {}: {}", email, e.getMessage());
                }
        }
}

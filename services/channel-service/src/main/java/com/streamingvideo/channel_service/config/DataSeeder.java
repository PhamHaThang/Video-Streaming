package com.streamingvideo.channel_service.config;

import com.streamingvideo.channel_service.entity.Channel;
import com.streamingvideo.channel_service.repository.ChannelRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.UUID;

/**
 * Seeds default channels for seed users in user-service.
 * <p>
 * Queries user_db directly (same PostgreSQL instance) to get all users,
 * then creates a channel for each user that doesn't already have one.
 * Channel name and handle are derived from the user's display_name and username.
 * <p>
 * Idempotent — skips channel creation if a channel for that userId already exists.
 */
@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final ChannelRepository channelRepository;

    @Override
    @Transactional
    public void run(String... args) {
        log.info("=== Channel DataSeeder: Checking seed data ===");

        String userDbUrl = buildUserDbUrl();
        String dbUser = env("POSTGRES_USERNAME", "postgres");
        String dbPass = env("POSTGRES_PASSWORD", "postgres");

        try (Connection conn = DriverManager.getConnection(userDbUrl, dbUser, dbPass);
             PreparedStatement ps = conn.prepareStatement(
                     "SELECT id, username, display_name FROM users")) {

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    UUID userId = UUID.fromString(rs.getString("id"));
                    String username = rs.getString("username");
                    String displayName = rs.getString("display_name");

                    createChannelIfMissing(userId, username, displayName);
                }
            }
        } catch (Exception e) {
            log.warn("Channel DataSeeder: cannot query user_db (non-fatal): {}", e.getMessage());
        }

        log.info("=== Channel DataSeeder: Completed ===");
    }

    private void createChannelIfMissing(UUID userId, String username, String displayName) {
        try {
            // Skip if user already has a channel
            if (channelRepository.findByUserId(userId).isPresent()) {
                log.debug("Channel for userId={} already exists, skipping", userId);
                return;
            }

            // Channel name = user's display name (fallback to username)
            String channelName = (displayName != null && !displayName.isBlank())
                    ? displayName
                    : username;

            // Build handle from username
            String safeHandle = username.toLowerCase().replaceAll("[^a-z0-9_]", "");
            if (safeHandle.length() < 3) safeHandle += "user";
            if (safeHandle.length() > 49) safeHandle = safeHandle.substring(0, 49);
            String handle = "@" + safeHandle;

            // Handle collision
            if (channelRepository.existsByHandle(handle)) {
                int suffix = (int) (Math.random() * 9000) + 1000;
                handle = "@" + (safeHandle.length() > 45
                        ? safeHandle.substring(0, 45) + suffix
                        : safeHandle + suffix);
            }

            Channel channel = Channel.builder()
                    .userId(userId)
                    .channelName(channelName)
                    .handle(handle)
                    .description("Kênh của " + channelName)
                    .build();

            channelRepository.save(channel);
            log.info("Seed channel created: '{}' (handle={}) for user '{}'",
                    channelName, handle, username);
        } catch (Exception e) {
            log.warn("Failed to create seed channel for user '{}': {}", username, e.getMessage());
        }
    }

    private String buildUserDbUrl() {
        String host = env("POSTGRES_HOST", "localhost");
        String port = env("POSTGRES_PORT", "5432");
        return "jdbc:postgresql://" + host + ":" + port + "/user_db";
    }

    private static String env(String key, String defaultValue) {
        String val = System.getenv(key);
        return (val != null && !val.isBlank()) ? val : defaultValue;
    }
}

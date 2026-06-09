package com.streamingvideo.analytics_service.cache;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

/**
 * In-memory cache mapping videoId → channelId.
 *
 * <p>Populated by:
 * <ol>
 *   <li>Listening to VIDEO_UPLOADED events (real-time)</li>
 *   <li>Fallback 1: querying ClickHouse video_events for previously stored channel_id</li>
 *   <li>Fallback 2: REST call to video-service via Eureka to get channelId</li>
 * </ol>
 *
 * <p>This cache ensures that events like VIEW_RECORDED, REACTION_CHANGED,
 * WATCH_PROGRESS, and COMMENT_CREATED (which only carry videoId) can be
 * enriched with the correct channelId before being inserted into ClickHouse.
 */
@Slf4j
@Component
public class VideoChannelCache {

    private final ConcurrentMap<UUID, UUID> videoToChannel = new ConcurrentHashMap<>();
    private final JdbcTemplate jdbc;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public VideoChannelCache(JdbcTemplate jdbc, RestTemplate restTemplate, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
    }

    /**
     * Register a videoId → channelId mapping (called when VIDEO_UPLOADED is consumed).
     */
    public void put(UUID videoId, UUID channelId) {
        if (videoId != null && channelId != null) {
            videoToChannel.put(videoId, channelId);
            log.debug("Cached videoId={} → channelId={}", videoId, channelId);
        }
    }

    /**
     * Resolve channelId for a given videoId.
     * Tries: in-memory cache → ClickHouse → video-service REST API.
     *
     * @return channelId or null if not found
     */
    public UUID resolve(UUID videoId) {
        if (videoId == null) return null;

        // 1. In-memory cache hit
        UUID channelId = videoToChannel.get(videoId);
        if (channelId != null) return channelId;

        // 2. Fallback: query ClickHouse for existing data
        channelId = resolveFromClickHouse(videoId);
        if (channelId != null) return channelId;

        // 3. Fallback: query video-service via REST
        channelId = resolveFromVideoService(videoId);
        return channelId;
    }

    private UUID resolveFromClickHouse(UUID videoId) {
        try {
            String sql = """
                SELECT channel_id FROM video_events
                WHERE video_id = ?
                  AND channel_id != '00000000-0000-0000-0000-000000000000'
                LIMIT 1
                """;
            UUID channelId = jdbc.query(sql, rs -> {
                if (rs.next()) {
                    String val = rs.getString("channel_id");
                    if (val != null && !val.isEmpty()) {
                        try {
                            return UUID.fromString(val);
                        } catch (IllegalArgumentException ignored) {}
                    }
                }
                return null;
            }, videoId.toString());

            if (channelId != null) {
                videoToChannel.put(videoId, channelId);
                log.debug("Resolved channelId from ClickHouse for videoId={}: {}", videoId, channelId);
            }
            return channelId;
        } catch (Exception e) {
            log.warn("Failed to resolve channelId from ClickHouse for videoId={}: {}", videoId, e.getMessage());
            return null;
        }
    }

    private UUID resolveFromVideoService(UUID videoId) {
        try {
            String url = "http://video-service/api/v1/videos/" + videoId;
            String response = restTemplate.getForObject(url, String.class);
            if (response != null) {
                JsonNode root = objectMapper.readTree(response);
                JsonNode dataNode = root.has("data") ? root.get("data") : root;
                if (dataNode.has("channelId") && !dataNode.get("channelId").isNull()) {
                    UUID channelId = UUID.fromString(dataNode.get("channelId").asText());
                    videoToChannel.put(videoId, channelId);
                    log.info("Resolved channelId from video-service for videoId={}: {}", videoId, channelId);
                    return channelId;
                }
            }
        } catch (Exception e) {
            log.warn("Failed to resolve channelId from video-service for videoId={}: {}", videoId, e.getMessage());
        }
        return null;
    }

    /**
     * Get cache size for monitoring.
     */
    public int size() {
        return videoToChannel.size();
    }
}

package com.streamingvideo.analytics_service.event;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamingvideo.analytics_service.cache.VideoChannelCache;
import com.streamingvideo.analytics_service.config.AnalyticsProperties;
import com.streamingvideo.analytics_service.model.VideoEvent;
import com.streamingvideo.common_lib.constant.KafkaTopics;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * Kafka consumer that buffers events in-memory and performs batch inserts
 * into ClickHouse for optimal write throughput.
 *
 * <p>Strategy: buffer events, flush every {@code app.analytics.batch-size}
 * events or every {@code app.analytics.flush-interval-seconds} seconds
 * (whichever comes first).
 *
 * <p>ClickHouse is optimized for batch inserts — never insert row-by-row.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AnalyticsEventConsumer {

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;
    private final AnalyticsProperties analyticsProperties;
    private final VideoChannelCache videoChannelCache;

    private final List<VideoEvent> buffer = Collections.synchronizedList(new ArrayList<>());

    /**
     * Listens to all analytics-relevant Kafka topics.
     */
    @KafkaListener(
            topics = {
                    KafkaTopics.VIDEO_UPLOADED,
                    KafkaTopics.VIEW_RECORDED,
                    KafkaTopics.REACTION_CHANGED,
                    KafkaTopics.WATCH_PROGRESS,
                    KafkaTopics.COMMENT_CREATED,
                    KafkaTopics.CHANNEL_SUBSCRIBED,
                    KafkaTopics.CHANNEL_UNSUBSCRIBED
            },
            groupId = "analytics-service-group"
    )
    public void handleEvent(ConsumerRecord<String, String> record) {
        try {
            VideoEvent event = parseEvent(record.topic(), record.value());
            if (event != null) {
                buffer.add(event);
                if (buffer.size() >= analyticsProperties.getBatchSize()) {
                    flush();
                }
            }
        } catch (Exception e) {
            log.error("Failed to parse event from topic={}: {}", record.topic(), e.getMessage());
        }
    }

    /**
     * Scheduled flush for low-traffic periods.
     */
    @Scheduled(fixedRateString = "${app.analytics.flush-interval-seconds:10}000")
    public void scheduledFlush() {
        if (!buffer.isEmpty()) {
            flush();
        }
    }

    private synchronized void flush() {
        if (buffer.isEmpty()) return;

        List<VideoEvent> batch = new ArrayList<>(buffer);
        buffer.clear();

        String sql = """
            INSERT INTO video_events
            (event_type, video_id, channel_id, user_id, category,
             watch_duration, total_duration, watch_percent, device_type, country)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """;

        try {
            jdbc.batchUpdate(sql, batch, batch.size(),
                    (ps, event) -> {
                        ps.setString(1, event.getEventType());
                        ps.setObject(2, event.getVideoId());
                        ps.setObject(3, event.getChannelId());
                        ps.setObject(4, event.getUserId());
                        ps.setString(5, event.getCategory() != null ? event.getCategory() : "");
                        ps.setInt(6, event.getWatchDuration());
                        ps.setInt(7, event.getTotalDuration());
                        ps.setFloat(8, event.getWatchPercent());
                        ps.setString(9, event.getDeviceType() != null ? event.getDeviceType() : "unknown");
                        ps.setString(10, event.getCountry() != null ? event.getCountry() : "");
                    });
            log.info("Flushed {} events to ClickHouse", batch.size());
        } catch (Exception e) {
            log.error("Failed to flush {} events to ClickHouse: {}", batch.size(), e.getMessage());
            // Re-add failed events to buffer for retry
            buffer.addAll(batch);
        }
    }

    /**
     * Parses a Kafka message from different topics into a unified VideoEvent model.
     */
    private VideoEvent parseEvent(String topic, String payload) {
        try {
            JsonNode json = objectMapper.readTree(payload);
            return switch (topic) {
                case KafkaTopics.VIDEO_UPLOADED -> {
                    // Cache videoId → channelId mapping (no event inserted)
                    UUID videoId = uuidOrNull(json, "videoId");
                    UUID channelId = uuidOrNull(json, "channelId");
                    if (videoId != null && channelId != null) {
                        videoChannelCache.put(videoId, channelId);
                        log.info("Cached video→channel mapping: {} → {}", videoId, channelId);
                    }
                    yield null; // No event to insert for VIDEO_UPLOADED
                }

                case KafkaTopics.VIEW_RECORDED -> {
                    UUID videoId = uuidOrNull(json, "videoId");
                    yield VideoEvent.builder()
                            .eventType("VIEW")
                            .videoId(videoId)
                            .channelId(videoChannelCache.resolve(videoId))
                            .userId(uuidOrNull(json, "userId"))
                            .build();
                }

                case KafkaTopics.REACTION_CHANGED -> {
                    String reaction = textOrNull(json, "reaction");
                    String eventType = "NONE".equals(reaction) ? null : reaction; // LIKE or DISLIKE
                    if (eventType == null) yield null; // skip NONE reactions
                    UUID videoId = uuidOrNull(json, "videoId");
                    yield VideoEvent.builder()
                            .eventType(eventType)
                            .videoId(videoId)
                            .channelId(videoChannelCache.resolve(videoId))
                            .userId(uuidOrNull(json, "userId"))
                            .build();
                }

                case KafkaTopics.WATCH_PROGRESS -> {
                    UUID videoId = uuidOrNull(json, "videoId");
                    yield VideoEvent.builder()
                            .eventType("PROGRESS")
                            .videoId(videoId)
                            .channelId(videoChannelCache.resolve(videoId))
                            .userId(uuidOrNull(json, "userId"))
                            .watchDuration(json.has("watchDuration") ? json.get("watchDuration").asInt() : 0)
                            .totalDuration(json.has("totalDuration") ? json.get("totalDuration").asInt() : 0)
                            .watchPercent(json.has("watchPercent") ? (float) json.get("watchPercent").asDouble() : 0f)
                            .build();
                }

                case KafkaTopics.COMMENT_CREATED -> {
                    UUID videoId = uuidOrNull(json, "videoId");
                    yield VideoEvent.builder()
                            .eventType("COMMENT")
                            .videoId(videoId)
                            .channelId(videoChannelCache.resolve(videoId))
                            .userId(uuidOrNull(json, "userId"))
                            .build();
                }

                case KafkaTopics.CHANNEL_SUBSCRIBED -> VideoEvent.builder()
                        .eventType("SUBSCRIBE")
                        .channelId(uuidOrNull(json, "channelId"))
                        .userId(uuidOrNull(json, "subscriberId"))
                        .build();

                case KafkaTopics.CHANNEL_UNSUBSCRIBED -> VideoEvent.builder()
                        .eventType("UNSUBSCRIBE")
                        .channelId(uuidOrNull(json, "channelId"))
                        .userId(uuidOrNull(json, "subscriberId"))
                        .build();

                default -> {
                    log.warn("Unknown analytics topic: {}", topic);
                    yield null;
                }
            };
        } catch (Exception e) {
            log.error("Error parsing event payload: {}", e.getMessage());
            return null;
        }
    }

    private UUID uuidOrNull(JsonNode json, String field) {
        if (json.has(field) && !json.get(field).isNull()) {
            try {
                return UUID.fromString(json.get(field).asText());
            } catch (IllegalArgumentException e) {
                return null;
            }
        }
        return null;
    }

    private String textOrNull(JsonNode json, String field) {
        return json.has(field) && !json.get(field).isNull() ? json.get(field).asText() : null;
    }
}

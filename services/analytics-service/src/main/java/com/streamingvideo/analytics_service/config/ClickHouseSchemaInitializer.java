package com.streamingvideo.analytics_service.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Auto-initializes ClickHouse schema on startup.
 * Creates tables and materialized views if they don't exist.
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
@SuppressWarnings({"SqlResolve", "SqlNoDataSourceInspection"})
public class ClickHouseSchemaInitializer implements CommandLineRunner {

    private final JdbcTemplate jdbc;

    @Override
    public void run(String... args) {
        log.info("Initializing ClickHouse schema...");
        try {
            createVideoEventsTable();
            createDailyVideoStats();
            createHourlyTrending();
            createDailyChannelStats();
            migrateSchema();
            log.info("ClickHouse schema initialized successfully");
        } catch (Exception e) {
            log.error("Failed to initialize ClickHouse schema: {}", e.getMessage(), e);
        }
    }

    /**
     * Applies schema migrations for existing tables.
     * Safe to run multiple times (idempotent).
     */
    private void migrateSchema() {
        try {
            // Add UNSUBSCRIBE and PROGRESS enum values if the table already existed without them
            jdbc.execute("""
                ALTER TABLE video_events
                MODIFY COLUMN event_type Enum8(
                    'VIEW' = 1,
                    'LIKE' = 2,
                    'DISLIKE' = 3,
                    'COMMENT' = 4,
                    'SHARE' = 5,
                    'SUBSCRIBE' = 6,
                    'UNSUBSCRIBE' = 7,
                    'PROGRESS' = 8
                )
                """);
            log.info("Schema migration: event_type enum updated");
        } catch (Exception e) {
            log.warn("Schema migration skipped (may already be applied): {}", e.getMessage());
        }
    }

    private void createVideoEventsTable() {
        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS video_events (
                event_id        UUID DEFAULT generateUUIDv4(),
                event_type      Enum8(
                    'VIEW' = 1,
                    'LIKE' = 2,
                    'DISLIKE' = 3,
                    'COMMENT' = 4,
                    'SHARE' = 5,
                    'SUBSCRIBE' = 6,
                    'UNSUBSCRIBE' = 7,
                    'PROGRESS' = 8
                ),
                video_id        UUID,
                channel_id      UUID,
                user_id         Nullable(UUID),
                category        LowCardinality(String) DEFAULT '',

                watch_duration  UInt32 DEFAULT 0,
                total_duration  UInt32 DEFAULT 0,
                watch_percent   Float32 DEFAULT 0,

                device_type     LowCardinality(String) DEFAULT 'unknown',
                country         LowCardinality(String) DEFAULT '',

                event_date      Date DEFAULT today(),
                event_time      DateTime DEFAULT now()
            )
            ENGINE = MergeTree()
            PARTITION BY toYYYYMM(event_date)
            ORDER BY (video_id, event_date, event_type)
            TTL event_date + INTERVAL 2 YEAR
            SETTINGS index_granularity = 8192
            """);
        log.info("Table video_events: OK");
    }

    private void createDailyVideoStats() {
        jdbc.execute("""
            CREATE MATERIALIZED VIEW IF NOT EXISTS mv_daily_video_stats
            ENGINE = SummingMergeTree()
            PARTITION BY toYYYYMM(event_date)
            ORDER BY (video_id, event_date)
            AS SELECT
                video_id,
                event_date,
                countIf(event_type = 'VIEW') AS views,
                sumIf(watch_duration, event_type = 'VIEW') AS total_watch_seconds,
                avgIf(watch_percent, event_type = 'VIEW') AS avg_watch_percent,
                countIf(event_type = 'LIKE') AS likes,
                countIf(event_type = 'DISLIKE') AS dislikes,
                countIf(event_type = 'COMMENT') AS comments,
                countIf(event_type = 'SHARE') AS shares,
                uniqIf(user_id, event_type = 'VIEW') AS unique_viewers
            FROM video_events
            GROUP BY video_id, event_date
            """);
        log.info("Materialized view mv_daily_video_stats: OK");
    }

    private void createHourlyTrending() {
        jdbc.execute("""
            CREATE MATERIALIZED VIEW IF NOT EXISTS mv_hourly_trending
            ENGINE = SummingMergeTree()
            ORDER BY (event_hour, video_id)
            TTL event_hour + INTERVAL 7 DAY
            AS SELECT
                toStartOfHour(event_time) AS event_hour,
                video_id,
                channel_id,
                category,
                count() AS event_count,
                countIf(event_type = 'VIEW') AS views,
                countIf(event_type = 'LIKE') AS likes,
                uniqIf(user_id, event_type = 'VIEW') AS unique_viewers
            FROM video_events
            GROUP BY event_hour, video_id, channel_id, category
            """);
        log.info("Materialized view mv_hourly_trending: OK");
    }

    private void createDailyChannelStats() {
        jdbc.execute("""
            CREATE MATERIALIZED VIEW IF NOT EXISTS mv_daily_channel_stats
            ENGINE = SummingMergeTree()
            ORDER BY (channel_id, event_date)
            AS SELECT
                channel_id,
                event_date,
                countIf(event_type = 'VIEW') AS total_views,
                sumIf(watch_duration, event_type = 'VIEW') AS total_watch_seconds,
                countIf(event_type = 'SUBSCRIBE') AS new_subscribers,
                uniqIf(user_id, event_type = 'VIEW') AS unique_viewers
            FROM video_events
            GROUP BY channel_id, event_date
            """);
        log.info("Materialized view mv_daily_channel_stats: OK");
    }
}

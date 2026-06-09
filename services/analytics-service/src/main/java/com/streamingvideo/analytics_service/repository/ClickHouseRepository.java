package com.streamingvideo.analytics_service.repository;

import com.streamingvideo.analytics_service.dto.response.ChannelOverviewResponse;
import com.streamingvideo.analytics_service.dto.response.TimeSeriesPoint;
import com.streamingvideo.analytics_service.dto.response.VideoOverviewResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@SuppressWarnings("SqlResolve")
@Repository
@RequiredArgsConstructor
public class ClickHouseRepository {
    private final JdbcTemplate jdbc;

    // ───────── Video Analytics ─────────

    public VideoOverviewResponse getVideoOverview(UUID videoId, int days) {
        String sql = """
            SELECT
                countIf(event_type = 'VIEW') AS total_views,
                sum(watch_duration) / 3600.0 AS watch_hours,
                avgIf(watch_percent, event_type = 'PROGRESS' AND watch_percent > 0) AS avg_percent,
                countIf(event_type = 'LIKE') AS likes,
                countIf(event_type = 'DISLIKE') AS dislikes,
                countIf(event_type = 'COMMENT') AS comments,
                uniqExactIf(user_id, event_type = 'VIEW') AS unique_viewers
            FROM video_events
            WHERE video_id = ?
              AND event_date >= today() - ?
            """;
        return jdbc.queryForObject(sql, (rs, i) ->
                        VideoOverviewResponse.builder()
                                .videoId(videoId.toString())
                                .period("LAST_" + days + "_DAYS")
                                .totalViews(rs.getLong("total_views"))
                                .totalWatchTimeHours(rs.getDouble("watch_hours"))
                                .avgViewPercent(rs.getDouble("avg_percent"))
                                .likes(rs.getLong("likes"))
                                .dislikes(rs.getLong("dislikes"))
                                .comments(rs.getLong("comments"))
                                .uniqueViewers(rs.getLong("unique_viewers"))
                                .build(),
                videoId.toString(), days);
    }

    public List<TimeSeriesPoint> getVideoViewsTimeSeries(
            UUID videoId, LocalDate start, LocalDate end) {
        String sql = """
            SELECT event_date, count() AS views
            FROM video_events
            WHERE video_id = ?
              AND event_type = 'VIEW'
              AND event_date BETWEEN ? AND ?
            GROUP BY event_date
            ORDER BY event_date
            """;
        return jdbc.query(sql, (rs, i) ->
                        new TimeSeriesPoint(rs.getString("event_date"),
                                rs.getLong("views")),
                videoId.toString(), start.toString(), end.toString());
    }

    // ───────── Channel Analytics ─────────

    public ChannelOverviewResponse getChannelOverview(UUID channelId, int days) {
        String sql = """
            SELECT
                countIf(event_type = 'VIEW') AS views,
                sum(watch_duration) / 3600.0 AS watch_hours,
                countIf(event_type = 'SUBSCRIBE') - countIf(event_type = 'UNSUBSCRIBE') AS subs,
                uniqExactIf(user_id, event_type = 'VIEW') AS unique_v
            FROM video_events
            WHERE channel_id = ?
              AND event_date >= today() - ?
            """;
        return jdbc.queryForObject(sql, (rs, i) ->
                        ChannelOverviewResponse.builder()
                                .channelId(channelId.toString())
                                .period("LAST_" + days + "_DAYS")
                                .totalViews(rs.getLong("views"))
                                .totalWatchTimeHours(rs.getDouble("watch_hours"))
                                .newSubscribers(rs.getLong("subs"))
                                .uniqueViewers(rs.getLong("unique_v"))
                                .build(),
                channelId.toString(), days);
    }

    public List<TimeSeriesPoint> getChannelSubscriberGrowth(
            UUID channelId, LocalDate start, LocalDate end) {
        String sql = """
            SELECT event_date, 
                   countIf(event_type = 'SUBSCRIBE') - countIf(event_type = 'UNSUBSCRIBE') AS subs
            FROM video_events
            WHERE channel_id = ?
              AND event_date BETWEEN ? AND ?
            GROUP BY event_date
            ORDER BY event_date
            """;
        return jdbc.query(sql, (rs, i) ->
                        new TimeSeriesPoint(rs.getString("event_date"),
                                rs.getLong("subs")),
                channelId.toString(), start.toString(), end.toString());
    }

    public List<TimeSeriesPoint> getChannelViewsTimeSeries(
            UUID channelId, LocalDate start, LocalDate end) {
        String sql = """
            SELECT event_date, count() AS views
            FROM video_events
            WHERE channel_id = ?
              AND event_type = 'VIEW'
              AND event_date BETWEEN ? AND ?
            GROUP BY event_date
            ORDER BY event_date
            """;
        return jdbc.query(sql, (rs, i) ->
                        new TimeSeriesPoint(rs.getString("event_date"),
                                rs.getLong("views")),
                channelId.toString(), start.toString(), end.toString());
    }

    // ───────── Trending ─────────

    public List<String> getTrendingVideoIds(int limit) {
        String sql = """
            SELECT video_id,
                   (SUM(views) * 3 + SUM(likes) * 2) AS score
            FROM mv_hourly_trending
            WHERE event_hour >= now() - INTERVAL 6 HOUR
            GROUP BY video_id
            ORDER BY score DESC
            LIMIT ?
            """;
        return jdbc.query(sql, (rs, i) -> rs.getString("video_id"), limit);
    }
}

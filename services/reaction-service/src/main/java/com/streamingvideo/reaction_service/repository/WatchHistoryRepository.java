package com.streamingvideo.reaction_service.repository;

import com.streamingvideo.reaction_service.entity.WatchHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WatchHistoryRepository extends JpaRepository<WatchHistory, UUID> {
    Page<WatchHistory> findByUserIdOrderByWatchedAtDesc(UUID userId, Pageable pageable);

    Optional<WatchHistory> findByUserIdAndVideoId(UUID userId, UUID videoId);

    void deleteByUserIdAndVideoId(UUID userId, UUID videoId);

    void deleteByUserId(UUID userId);

    @Modifying
    @Query(value = """
            INSERT INTO watch_history (id, user_id, video_id, watch_duration, total_duration, watch_percent, last_position, watched_at, created_at, updated_at)
            VALUES (gen_random_uuid(), :userId, :videoId, :watchDuration, :totalDuration, :watchPercent, :lastPosition, NOW(), NOW(), NOW())
            ON CONFLICT (user_id, video_id) DO UPDATE SET
                watch_duration = GREATEST(watch_history.watch_duration, :watchDuration),
                watch_percent = GREATEST(watch_history.watch_percent, :watchPercent),
                last_position = :lastPosition,
                watched_at = NOW(),
                updated_at = NOW()
            """, nativeQuery = true)
    void upsertWatchHistory(
            @Param("userId") UUID userId,
            @Param("videoId") UUID videoId,
            @Param("watchDuration") Integer watchDuration,
            @Param("totalDuration") Integer totalDuration,
            @Param("watchPercent") BigDecimal watchPercent,
            @Param("lastPosition") Integer lastPosition);
}

package com.streamingvideo.reaction_service.entity;

import com.streamingvideo.common_lib.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "watch_history",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "video_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WatchHistory extends BaseEntity {
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "video_id", nullable = false)
    private UUID videoId;

    @Builder.Default
    @Column(name = "watch_duration")
    private Integer watchDuration = 0;
    @Builder.Default
    @Column(name = "total_duration")
    private Integer totalDuration = 0;
    @Builder.Default
    @Column(name = "watch_percent")
    private BigDecimal watchPercent = BigDecimal.ZERO;
    @Builder.Default
    @Column(name = "last_position")
    private Integer lastPosition = 0;

    @Builder.Default
    @Column(name = "watched_at", nullable = false)
    private LocalDateTime watchedAt = LocalDateTime.now();
}

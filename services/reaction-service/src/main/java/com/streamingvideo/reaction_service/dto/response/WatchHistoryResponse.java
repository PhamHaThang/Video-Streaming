package com.streamingvideo.reaction_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class WatchHistoryResponse {
    private UUID userId;
    private UUID videoId;
    @Builder.Default
    private Integer watchDuration = 0;
    @Builder.Default
    private Integer totalDuration = 0;
    @Builder.Default
    private BigDecimal watchPercent = BigDecimal.ZERO;
    @Builder.Default
    private Integer lastPosition = 0;
    @Builder.Default
    private LocalDateTime watchedAt = LocalDateTime.now();
}

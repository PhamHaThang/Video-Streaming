package com.streamingvideo.reaction_service.service.impl;

import com.streamingvideo.common_lib.dto.event.WatchProgressEvent;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.reaction_service.dto.request.WatchProgressRequest;
import com.streamingvideo.reaction_service.dto.response.WatchHistoryResponse;
import com.streamingvideo.reaction_service.entity.WatchHistory;
import com.streamingvideo.reaction_service.event.ReactionEventPublisher;
import com.streamingvideo.reaction_service.repository.WatchHistoryRepository;
import com.streamingvideo.reaction_service.service.WatchHistoryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class WatchHistoryServiceImpl implements WatchHistoryService {

    private final WatchHistoryRepository watchHistoryRepository;
    private final ReactionEventPublisher reactionEventPublisher;

    @Override
    @Transactional
    public void recordWatchProgress(UUID userId, WatchProgressRequest request) {
        BigDecimal watchPercent = calculateWatchPercent(request.getWatchDuration(), request.getTotalDuration());

        watchHistoryRepository.upsertWatchHistory(
                userId,
                request.getVideoId(),
                request.getWatchDuration(),
                request.getTotalDuration(),
                watchPercent,
                request.getLastPosition());

        reactionEventPublisher.publishWatchProgressEvent(WatchProgressEvent.builder()
                .userId(userId)
                .videoId(request.getVideoId())
                .watchDuration(request.getWatchDuration())
                .totalDuration(request.getTotalDuration())
                .watchPercent(watchPercent.doubleValue())
                .build());

        log.info("Recorded watch progress: userId={}, videoId={}, percent={}%",
                userId, request.getVideoId(), watchPercent);
    }

    @Override
    public PageResponse<WatchHistoryResponse> getHistory(UUID userId, Pageable pageable) {
        Page<WatchHistory> page = watchHistoryRepository.findByUserIdOrderByWatchedAtDesc(userId, pageable);
        return PageResponse.of(page, this::toWatchHistoryResponse);
    }

    @Override
    @Transactional
    public void removeFromHistory(UUID userId, UUID videoId) {
        watchHistoryRepository.deleteByUserIdAndVideoId(userId, videoId);
        log.info("Removed from history: userId={}, videoId={}", userId, videoId);
    }

    @Override
    @Transactional
    public void clearHistory(UUID userId) {
        watchHistoryRepository.deleteByUserId(userId);
        log.info("Cleared all history for userId={}", userId);
    }

    private BigDecimal calculateWatchPercent(int watchDuration, int totalDuration) {
        if (totalDuration <= 0) {
            return BigDecimal.ZERO;
        }
        return BigDecimal.valueOf(watchDuration)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(totalDuration), 2, RoundingMode.HALF_UP);
    }

    private WatchHistoryResponse toWatchHistoryResponse(WatchHistory history) {
        return WatchHistoryResponse.builder()
                .userId(history.getUserId())
                .videoId(history.getVideoId())
                .watchDuration(history.getWatchDuration())
                .totalDuration(history.getTotalDuration())
                .watchPercent(history.getWatchPercent())
                .lastPosition(history.getLastPosition())
                .watchedAt(history.getWatchedAt())
                .build();
    }
}

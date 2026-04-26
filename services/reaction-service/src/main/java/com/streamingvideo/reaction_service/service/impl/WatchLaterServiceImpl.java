package com.streamingvideo.reaction_service.service.impl;

import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.reaction_service.dto.response.WatchLaterResponse;
import com.streamingvideo.reaction_service.entity.WatchLater;
import com.streamingvideo.reaction_service.repository.WatchLaterRepository;
import com.streamingvideo.reaction_service.service.WatchLaterService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class WatchLaterServiceImpl implements WatchLaterService {

    private final WatchLaterRepository watchLaterRepository;

    @Override
    @Transactional
    public void addToWatchLater(UUID userId, UUID videoId) {
        if (watchLaterRepository.existsByUserIdAndVideoId(userId, videoId)) {
            log.info("Video already in watch later: userId={}, videoId={}", userId, videoId);
            throw new AppException(ErrorCode.VIDEO_ALREADY_IN_WATCH_LATER);
        }
        watchLaterRepository.save(WatchLater.builder()
                .userId(userId)
                .videoId(videoId)
                .build());
        log.info("Added to watch later: userId={}, videoId={}", userId, videoId);
    }

    @Override
    @Transactional
    public void removeFromWatchLater(UUID userId, UUID videoId) {
        if (!watchLaterRepository.existsByUserIdAndVideoId(userId, videoId)) {
            log.info("Video not in watch later: userId={}, videoId={}", userId, videoId);
            throw new AppException(ErrorCode.VIDEO_NOT_IN_WATCH_LATER);
        }
        watchLaterRepository.deleteByUserIdAndVideoId(userId, videoId);
        log.info("Removed from watch later: userId={}, videoId={}", userId, videoId);
    }

    @Override
    public PageResponse<WatchLaterResponse> getWatchLaterList(UUID userId, Pageable pageable) {
        Page<WatchLater> page = watchLaterRepository.findByUserIdOrderByAddedAtDesc(userId, pageable);
        return PageResponse.of(page, this::toWatchLaterResponse);
    }

    @Override
    public boolean isInWatchLater(UUID userId, UUID videoId) {
        return watchLaterRepository.existsByUserIdAndVideoId(userId, videoId);
    }

    private WatchLaterResponse toWatchLaterResponse(WatchLater watchLater) {
        return WatchLaterResponse.builder()
                .userId(watchLater.getUserId())
                .videoId(watchLater.getVideoId())
                .addedAt(watchLater.getAddedAt())
                .build();
    }
}

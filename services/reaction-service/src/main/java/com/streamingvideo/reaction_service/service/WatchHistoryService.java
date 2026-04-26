package com.streamingvideo.reaction_service.service;

import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.reaction_service.dto.request.WatchProgressRequest;
import com.streamingvideo.reaction_service.dto.response.WatchHistoryResponse;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface WatchHistoryService {
    void recordWatchProgress(UUID userId, WatchProgressRequest request);

    PageResponse<WatchHistoryResponse> getHistory(UUID userId, Pageable pageable);

    void removeFromHistory(UUID userId, UUID videoId);

    void clearHistory(UUID userId);
}

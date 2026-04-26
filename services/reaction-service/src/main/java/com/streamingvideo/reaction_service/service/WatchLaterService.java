package com.streamingvideo.reaction_service.service;

import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.reaction_service.dto.response.WatchLaterResponse;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface WatchLaterService {
    void addToWatchLater(UUID userId, UUID videoId);

    void removeFromWatchLater(UUID userId, UUID videoId);

    PageResponse<WatchLaterResponse> getWatchLaterList(UUID userId, Pageable pageable);

    boolean isInWatchLater(UUID userId, UUID videoId);
}

package com.streamingvideo.reaction_service.service;

import com.streamingvideo.reaction_service.dto.response.ReactionResponse;
import com.streamingvideo.reaction_service.entity.enums.ReactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface VideoReactionService {
    ReactionResponse toggleReaction(UUID userId, UUID videoId, ReactionType action);

    ReactionResponse getStatus(UUID userId, UUID videoId);

    Page<UUID> getLikedVideoIds(UUID userId, Pageable pageable);
}

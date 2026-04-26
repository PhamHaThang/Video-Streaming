package com.streamingvideo.reaction_service.service;

import com.streamingvideo.reaction_service.dto.response.ReactionResponse;
import com.streamingvideo.reaction_service.entity.enums.ReactionType;

import java.util.UUID;

public interface VideoReactionService {
    public ReactionResponse toggleReaction(UUID userId, UUID videoId, ReactionType action);

    public ReactionResponse getStatus(UUID userId, UUID videoId);

}

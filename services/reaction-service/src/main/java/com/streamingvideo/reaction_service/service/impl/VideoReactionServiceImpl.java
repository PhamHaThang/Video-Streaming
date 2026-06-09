package com.streamingvideo.reaction_service.service.impl;

import com.streamingvideo.common_lib.dto.event.ReactionChangedEvent;
import com.streamingvideo.reaction_service.dto.response.ReactionResponse;
import com.streamingvideo.reaction_service.entity.VideoReaction;
import com.streamingvideo.reaction_service.entity.enums.ReactionType;
import com.streamingvideo.reaction_service.event.ReactionEventPublisher;
import com.streamingvideo.reaction_service.repository.VideoReactionRepository;
import com.streamingvideo.reaction_service.service.ReactionCountService;
import com.streamingvideo.reaction_service.service.VideoReactionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class VideoReactionServiceImpl implements VideoReactionService {
    private final ReactionCountService reactionCountService;
    private final VideoReactionRepository videoReactionRepository;
    private final ReactionEventPublisher reactionEventPublisher;

    @Override
    @Transactional
    public ReactionResponse toggleReaction(UUID userId, UUID videoId, ReactionType action) {
        Optional<VideoReaction> existingReaction = videoReactionRepository.findByUserIdAndVideoId(userId, videoId);
        ReactionType resultReaction;
        ReactionType previousReaction;
        if (existingReaction.isPresent()) {
            VideoReaction reation = existingReaction.get();
            previousReaction = reation.getReaction();
            if (reation.getReaction() == action) {
                // User is toggling off the same reaction
                videoReactionRepository.delete(reation);
                reactionCountService.decrement(videoId, action);
                resultReaction = ReactionType.NONE;
            } else {
                // User is switching reaction type
                ReactionType oldReaction = reation.getReaction();
                reation.setReaction(action);
                videoReactionRepository.save(reation);
                reactionCountService.decrement(videoId, oldReaction);
                reactionCountService.increment(videoId, action);
                resultReaction = action;
            }
        } else {
            previousReaction = ReactionType.NONE;
            // User is adding a new reaction
            videoReactionRepository.save(VideoReaction.builder()
                    .userId(userId).videoId(videoId).reaction(action).build());
            reactionCountService.increment(videoId, action);
            resultReaction = action;
        }
        reactionEventPublisher.publishReactionChangedEvent(ReactionChangedEvent.builder()
                .videoId(videoId)
                .userId(userId)
                .reaction(resultReaction.name())
                .previousReaction(previousReaction.name())
                .build());
        return ReactionResponse.builder()
                .videoId(videoId)
                .userReaction(resultReaction.name())
                .likeCount(reactionCountService.getLikeCount(videoId))
                .dislikeCount(reactionCountService.getDislikeCount(videoId))
                .build();
    }

    @Override
    public ReactionResponse getStatus(UUID userId, UUID videoId) {
        String reaction = videoReactionRepository.findByUserIdAndVideoId(userId, videoId)
                .map(vr -> vr.getReaction().name())
                .orElse("NONE");
        return ReactionResponse.builder()
                .videoId(videoId)
                .userReaction(reaction)
                .likeCount(reactionCountService.getLikeCount(videoId))
                .dislikeCount(reactionCountService.getDislikeCount(videoId))
                .build();
    }

    @Override
    public Page<UUID> getLikedVideoIds(UUID userId, Pageable pageable) {
        return videoReactionRepository
                .findByUserIdAndReaction(userId, ReactionType.LIKE, pageable)
                .map(VideoReaction::getVideoId);
    }
}

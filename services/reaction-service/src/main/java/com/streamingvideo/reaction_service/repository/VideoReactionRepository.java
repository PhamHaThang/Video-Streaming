package com.streamingvideo.reaction_service.repository;

import com.streamingvideo.reaction_service.entity.VideoReaction;
import com.streamingvideo.reaction_service.entity.enums.ReactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface VideoReactionRepository extends JpaRepository<VideoReaction, UUID> {
    Optional<VideoReaction> findByUserIdAndVideoId(UUID userId, UUID videoId);
    Page<VideoReaction> findByUserIdAndReaction(UUID userId, ReactionType reaction, Pageable pageable);
    void deleteByUserId(UUID userId);
}

package com.streamingvideo.reaction_service.repository;

import com.streamingvideo.reaction_service.entity.VideoReaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface VideoReactionRepository extends JpaRepository<VideoReaction, UUID> {
    Optional<VideoReaction> findByUserIdAndVideoId(UUID userId, UUID videoId);
}

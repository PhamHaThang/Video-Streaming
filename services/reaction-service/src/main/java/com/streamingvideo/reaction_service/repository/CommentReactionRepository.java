package com.streamingvideo.reaction_service.repository;

import com.streamingvideo.reaction_service.entity.CommentReaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CommentReactionRepository extends JpaRepository<CommentReaction, UUID> {
    Optional<CommentReaction> findByUserIdAndCommentId(UUID userId, String commentId);

    boolean existsByUserIdAndCommentId(UUID userId, String commentId);

    void deleteByUserIdAndCommentId(UUID userId, String commentId);

    long countByCommentId(String commentId);
    
    void deleteByUserId(UUID userId);
}

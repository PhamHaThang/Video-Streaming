package com.streamingvideo.reaction_service.entity;

import com.streamingvideo.common_lib.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "comment_reactions", uniqueConstraints = @UniqueConstraint(columnNames = { "user_id", "comment_id" }))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommentReaction extends BaseEntity {
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "comment_id", nullable = false, length = 50)
    private String commentId;
}

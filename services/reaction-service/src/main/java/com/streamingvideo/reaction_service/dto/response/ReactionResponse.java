package com.streamingvideo.reaction_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ReactionResponse {
    private UUID videoId;
    private String userReaction; // "LIKE", "DISLIKE", "NONE"
    private Long likeCount;
    private Long dislikeCount;
}

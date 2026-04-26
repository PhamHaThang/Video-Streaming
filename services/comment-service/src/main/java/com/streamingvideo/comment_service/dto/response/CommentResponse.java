package com.streamingvideo.comment_service.dto.response;

import com.streamingvideo.common_lib.common.UserSnapshot;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CommentResponse {
    private String commentId;
    private String videoId;
    private String content;
    private UserSnapshot user;
    private String parentId;
    private Integer likeCount;
    private Integer replyCount;
    private Boolean isPinned;
    private Boolean isHearted;
    private Boolean isEdited;
    private List<String> mentions;
    private Instant createdAt;
    private List<CommentResponse> topReplies;
}

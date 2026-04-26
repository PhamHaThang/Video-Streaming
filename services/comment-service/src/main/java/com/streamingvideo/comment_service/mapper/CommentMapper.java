package com.streamingvideo.comment_service.mapper;

import com.streamingvideo.comment_service.document.Comment;
import com.streamingvideo.comment_service.dto.request.CreateCommentRequest;
import com.streamingvideo.comment_service.dto.response.CommentResponse;

public class CommentMapper {
    public static CommentResponse toCommentResponse(Comment comment) {
        if (comment == null) return null;
        return CommentResponse.builder()
                .commentId(comment.getId())
                .videoId(comment.getVideoId())
                .content(comment.getContent())
                .user(comment.getUser())
                .parentId(comment.getParentId())
                .likeCount(comment.getLikeCount())
                .replyCount(comment.getReplyCount())
                .isPinned(comment.getIsPinned())
                .isHearted(comment.getIsHearted())
                .isEdited(comment.getIsEdited())
                .mentions(comment.getMentions())
                .createdAt(comment.getCreatedAt())
                .build();
    }

    public static Comment toComment(CreateCommentRequest request) {
        return Comment.builder()
                .videoId(request.getVideoId())
                .content(request.getContent())
                .parentId(request.getParentId())
                .build();
    }
}

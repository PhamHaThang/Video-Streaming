package com.streamingvideo.comment_service.service;

import com.streamingvideo.comment_service.dto.request.CreateCommentRequest;
import com.streamingvideo.comment_service.dto.request.UpdateCommentRequest;
import com.streamingvideo.comment_service.dto.response.CommentListResponse;
import com.streamingvideo.comment_service.dto.response.CommentResponse;
import com.streamingvideo.common_lib.common.UserSnapshot;

public interface CommentService {
    CommentResponse createComment(UserSnapshot userSnapshot, CreateCommentRequest request);

    CommentListResponse getComments(String videoId, int limit, String sort);

    CommentResponse updateComment(String commentId, String userId, UpdateCommentRequest request);

    void deleteComment(String commentId, String userId, String roles);

    CommentResponse togglePinComment(String commentId, String videoId);

    CommentResponse toggleHeartComment(String commentId);

    CommentListResponse getReplies(String commentId, int limit);

    long getCommentCount(String videoId);
}

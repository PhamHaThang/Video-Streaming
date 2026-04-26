package com.streamingvideo.comment_service.service.impl;

import com.streamingvideo.comment_service.document.Comment;
import com.streamingvideo.comment_service.dto.request.CreateCommentRequest;
import com.streamingvideo.comment_service.dto.request.UpdateCommentRequest;
import com.streamingvideo.comment_service.dto.response.CommentListResponse;
import com.streamingvideo.comment_service.dto.response.CommentResponse;
import com.streamingvideo.comment_service.event.CommentEventPublisher;
import com.streamingvideo.comment_service.mapper.CommentMapper;
import com.streamingvideo.comment_service.repository.CommentRepository;
import com.streamingvideo.comment_service.service.CommentCountService;
import com.streamingvideo.comment_service.service.CommentService;
import com.streamingvideo.common_lib.common.UserSnapshot;
import com.streamingvideo.common_lib.dto.event.CommentCreatedEvent;
import com.streamingvideo.common_lib.dto.event.CommentDeletedEvent;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class CommentServiceImpl implements CommentService {
    private final CommentRepository commentRepository;
    private final MongoTemplate mongoTemplate;
    private final CommentCountService commentCountService;
    private final CommentEventPublisher commentEventPublisher;

    private static final Pattern MENTION_PATTERN = Pattern.compile("@([a-zA-Z0-9_]{3,30})");

    @Override
    public CommentResponse createComment(UserSnapshot userSnapshot, CreateCommentRequest request) {
        List<String> mentions = parseMentions(request.getContent());

        Comment comment = CommentMapper.toComment(request);
        comment.setUser(UserSnapshot.builder()
                .userId(userSnapshot.getUserId())
                .displayName(userSnapshot.getDisplayName())
                .avatarUrl(userSnapshot.getAvatarUrl())
                .build());
        comment.setMentions(mentions);
        comment = commentRepository.save(comment);

        if (comment.getParentId() != null) {
            mongoTemplate.updateFirst(
                    Query.query(Criteria.where("id").is(request.getParentId())),
                    new Update().inc("replyCount", 1),
                    Comment.class
            );
        }
        commentCountService.increment(request.getVideoId());
        commentEventPublisher.publishCommentCreatedEvent(CommentCreatedEvent.builder()
                .commentId(comment.getId())
                .videoId(UUID.fromString(comment.getVideoId()))
                .userId(UUID.fromString(comment.getUser().getUserId()))
                .content(comment.getContent())
                .parentId(comment.getParentId())
                .mentions(mentions)
                .build());
        log.info("Comment created: id={}, videoId={}", comment.getId(), comment.getVideoId());
        return CommentMapper.toCommentResponse(comment);
    }

    @Override
    public CommentListResponse getComments(String videoId, int limit, String sort) {
        Sort mongoSort = switch (sort) {
            case "top" -> Sort.by(Sort.Direction.DESC, "likeCount");
            case "oldest" -> Sort.by(Sort.Direction.ASC, "createdAt");
            default -> Sort.by(Sort.Direction.DESC, "createdAt"); // newest
        };
        Page<Comment> page = commentRepository.findTopLevelByVideoId(videoId, PageRequest.of(0, limit, mongoSort));

        List<CommentResponse> responses = page.getContent().stream()
                .map(c -> {
                    CommentResponse response = CommentMapper.toCommentResponse(c);
                    List<Comment> replies = commentRepository.findRepliesByParentId(
                            c.getId(), PageRequest.of(0, 2, Sort.by("createdAt")));
                    response.setTopReplies(replies.stream().map(CommentMapper::toCommentResponse).toList());
                    return response;
                })
                .toList();
        return CommentListResponse.builder()
                .comments(responses)
                .hasMore(page.hasNext())
                .nextCursor(responses.isEmpty() ? null :
                        responses.get(responses.size() - 1).getCommentId())
                .build();
    }

    @Override
    public CommentResponse updateComment(String commentId, String userId, UpdateCommentRequest request) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new AppException(ErrorCode.COMMENT_NOT_FOUND, "Không tìm thấy bình luận"));
        if (!comment.getUser().getUserId().equals(userId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "Bạn không có quyền chỉnh sửa bình luận này");
        }
        comment.setContent(request.getContent());
        comment.setMentions(parseMentions(request.getContent()));
        comment.setIsEdited(true);
        comment.setUpdatedAt(Instant.now());
        comment = commentRepository.save(comment);
        log.info("Comment updated: id={}", comment.getId());
        return CommentMapper.toCommentResponse(comment);
    }

    @Override
    public void deleteComment(String commentId, String userId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new AppException(ErrorCode.COMMENT_NOT_FOUND, "Không tìm thấy bình luận"));
        if (!comment.getUser().getUserId().equals(userId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "Bạn không có quyền xóa bình luận này");
        }
        comment.setIsDeleted(true);
        comment.setDeletedAt(Instant.now());
        commentRepository.save(comment);

        // Nếu xóa reply → giảm replyCount của parent
        if (comment.getParentId() != null) {
            mongoTemplate.updateFirst(
                    Query.query(Criteria.where("id").is(comment.getParentId())),
                    new Update().inc("replyCount", -1),
                    Comment.class
            );
        }

        commentCountService.decrement(comment.getVideoId());
        log.info("Comment deleted: id={}, videoId={}", comment.getId(), comment.getVideoId());
        commentEventPublisher.publishCommentDeletedEvent(CommentDeletedEvent.builder()
                .commentId(comment.getId())
                .videoId(UUID.fromString(comment.getVideoId()))
                .userId(UUID.fromString(userId))
                .build());
    }

    @Override
    public CommentResponse togglePinComment(String commentId, String videoId) {
        // Unpin existing
        commentRepository.findByVideoIdAndIsPinnedTrue(videoId)
                .ifPresent(existing -> {
                    existing.setIsPinned(false);
                    commentRepository.save(existing);
                });
        // Pin new
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new AppException(ErrorCode.COMMENT_NOT_FOUND, "Không tìm thấy bình luận"));
        comment.setIsPinned(true);
        comment = commentRepository.save(comment);
        log.info("Comment pinned: id={}, videoId={}", comment.getId(), comment.getVideoId());
        return CommentMapper.toCommentResponse(comment);
    }

    @Override
    public CommentResponse toggleHeartComment(String commentId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new AppException(ErrorCode.COMMENT_NOT_FOUND, "Không tìm thấy bình luận"));
        comment.setIsHearted(!comment.getIsHearted());
        commentRepository.save(comment);
        return CommentMapper.toCommentResponse(comment);
    }

    @Override
    public CommentListResponse getReplies(String commentId, int limit) {
        List<Comment> replies = commentRepository.findRepliesByParentId(
                commentId, PageRequest.of(0, Math.min(limit, 50), Sort.by("createdAt")));
        List<CommentResponse> responses = replies.stream()
                .map(CommentMapper::toCommentResponse)
                .toList();
        return CommentListResponse.builder()
                .comments(responses)
                .hasMore(replies.size() == limit)
                .nextCursor(responses.isEmpty() ? null :
                        responses.get(responses.size() - 1).getCommentId())
                .build();
    }

    @Override
    public long getCommentCount(String videoId) {
        return commentCountService.getCount(videoId);
    }

    private List<String> parseMentions(String content) {
        Matcher matcher = MENTION_PATTERN.matcher(content);
        List<String> mentions = new java.util.ArrayList<>();
        while (matcher.find()) mentions.add(matcher.group(1));
        return mentions;
    }
}

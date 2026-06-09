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
import com.streamingvideo.common_lib.dto.event.CommentRepliedEvent;
import com.streamingvideo.common_lib.dto.event.VideoCommentedEvent;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.web.client.RestTemplate;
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
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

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
        final Comment savedComment = commentRepository.save(comment);

        if (savedComment.getParentId() != null) {
            mongoTemplate.updateFirst(
                    Query.query(Criteria.where("id").is(request.getParentId())),
                    new Update().inc("replyCount", 1),
                    Comment.class
            );
            // Fetch parent comment to notify its author
            try {
                commentRepository.findById(savedComment.getParentId()).ifPresent(parentComment -> {
                    if (parentComment.getUser() != null && parentComment.getUser().getUserId() != null) {
                        commentEventPublisher.publishCommentRepliedEvent(CommentRepliedEvent.builder()
                                .commentId(savedComment.getId())
                                .videoId(UUID.fromString(savedComment.getVideoId()))
                                .parentCommentId(parentComment.getId())
                                .parentAuthorId(UUID.fromString(parentComment.getUser().getUserId()))
                                .replyAuthorId(UUID.fromString(savedComment.getUser().getUserId()))
                                .replyAuthorName(savedComment.getUser().getDisplayName())
                                .replyAuthorAvatar(savedComment.getUser().getAvatarUrl())
                                .replyContent(savedComment.getContent())
                                .build());
                    }
                });
            } catch (Exception e) {
                log.error("Failed to publish reply notification for parentId={}: {}", savedComment.getParentId(), e.getMessage());
            }
        } else {
            // Top-level comment -> Notify video owner
            try {
                String url = "http://video-service/api/v1/videos/" + savedComment.getVideoId();
                String responseStr = restTemplate.getForObject(url, String.class);
                if (responseStr != null) {
                    JsonNode root = objectMapper.readTree(responseStr);
                    JsonNode dataNode = root.has("data") ? root.get("data") : root;
                    if (dataNode.has("userId") && !dataNode.get("userId").isNull()) {
                        UUID videoOwnerId = UUID.fromString(dataNode.get("userId").asText());
                        String videoTitle = dataNode.has("title") ? dataNode.get("title").asText() : "";
                        commentEventPublisher.publishVideoCommentedEvent(VideoCommentedEvent.builder()
                                .commentId(savedComment.getId())
                                .videoId(UUID.fromString(savedComment.getVideoId()))
                                .videoTitle(videoTitle)
                                .videoOwnerId(videoOwnerId)
                                .commenterId(UUID.fromString(savedComment.getUser().getUserId()))
                                .commenterName(savedComment.getUser().getDisplayName())
                                .commenterAvatar(savedComment.getUser().getAvatarUrl())
                                .commentContent(savedComment.getContent())
                                .build());
                    }
                }
            } catch (Exception e) {
                log.error("Failed to publish comment notification to video owner for videoId={}: {}", savedComment.getVideoId(), e.getMessage());
            }
        }
        commentCountService.increment(request.getVideoId());
        commentEventPublisher.publishCommentCreatedEvent(CommentCreatedEvent.builder()
                .commentId(savedComment.getId())
                .videoId(UUID.fromString(savedComment.getVideoId()))
                .userId(UUID.fromString(savedComment.getUser().getUserId()))
                .content(savedComment.getContent())
                .parentId(savedComment.getParentId())
                .mentions(mentions)
                .build());
        log.info("Comment created: id={}, videoId={}", savedComment.getId(), savedComment.getVideoId());
        return CommentMapper.toCommentResponse(savedComment);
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
    public void deleteComment(String commentId, String userId, String roles) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new AppException(ErrorCode.COMMENT_NOT_FOUND, "Không tìm thấy bình luận"));
        
        boolean isAuthor = comment.getUser().getUserId().equals(userId);
        boolean isAdmin = roles != null && roles.contains("ADMIN");
        
        if (!isAuthor && !isAdmin) {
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
        log.info("Comment deleted: id={}, videoId={}, by={}", comment.getId(), comment.getVideoId(), userId);
        commentEventPublisher.publishCommentDeletedEvent(CommentDeletedEvent.builder()
                .commentId(comment.getId())
                .videoId(UUID.fromString(comment.getVideoId()))
                .userId(UUID.fromString(userId))
                .build());
    }

    @Override
    public CommentResponse togglePinComment(String commentId, String videoId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new AppException(ErrorCode.COMMENT_NOT_FOUND, "Không tìm thấy bình luận"));

        boolean alreadyPinned = Boolean.TRUE.equals(comment.getIsPinned());

        if (alreadyPinned) {
            // Unpin this comment
            comment.setIsPinned(false);
            comment = commentRepository.save(comment);
            log.info("Comment unpinned: id={}, videoId={}", comment.getId(), videoId);
        } else {
            // Unpin any existing pinned comment for this video
            commentRepository.findByVideoIdAndIsPinnedTrue(videoId)
                    .ifPresent(existing -> {
                        existing.setIsPinned(false);
                        commentRepository.save(existing);
                    });
            // Pin this comment
            comment.setIsPinned(true);
            comment = commentRepository.save(comment);
            log.info("Comment pinned: id={}, videoId={}", comment.getId(), videoId);
        }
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

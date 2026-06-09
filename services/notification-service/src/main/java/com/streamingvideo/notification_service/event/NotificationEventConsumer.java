package com.streamingvideo.notification_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.ChannelSubscribedEvent;
import com.streamingvideo.common_lib.dto.event.CommentRepliedEvent;
import com.streamingvideo.common_lib.dto.event.VideoCommentedEvent;
import com.streamingvideo.common_lib.dto.event.EmailVerificationRequestedEvent;
import com.streamingvideo.common_lib.dto.event.PasswordResetRequestedEvent;
import com.streamingvideo.notification_service.dto.respone.NotificationResponse;
import com.streamingvideo.notification_service.enums.NotificationType;
import com.streamingvideo.notification_service.service.EmailService;
import com.streamingvideo.notification_service.service.NotificationService;
import com.streamingvideo.notification_service.service.WebSocketNotificationSender;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationEventConsumer {

    private final NotificationService notificationService;
    private final WebSocketNotificationSender wsSender;
    private final EmailService emailService;

    // ───────────────────────── comment.replied ─────────────────────────

    /**
     * comment.replied → notify parent comment author.
     * Skips self-replies (author replying to own comment).
     */
    @KafkaListener(topics = KafkaTopics.COMMENT_REPLIED, groupId = "notification-service-group")
    public void handleCommentReplied(CommentRepliedEvent event) {
        try {
            if (event.getParentAuthorId().equals(event.getReplyAuthorId())) {
                log.debug("Skipping self-reply notification for user {}", event.getReplyAuthorId());
                return;
            }

            NotificationResponse notification = notificationService.createNotification(
                    event.getParentAuthorId().toString(),
                    NotificationType.COMMENT_REPLY,
                    event.getReplyAuthorName() + " đã trả lời bình luận của bạn",
                    event.getReplyContent(),
                    null,
                    "/watch/" + event.getVideoId(),
                    event.getReplyAuthorId().toString(),
                    event.getReplyAuthorName(),
                    event.getReplyAuthorAvatar()
            );

            if (notification != null) {
                wsSender.sendToUser(event.getParentAuthorId().toString(), notification);
            }
            log.info("Processed COMMENT_REPLY notification for user {}", event.getParentAuthorId());
        } catch (Exception e) {
            log.error("Failed to process COMMENT_REPLIED event (commentId={}): {}",
                    event.getCommentId(), e.getMessage(), e);
        }
    }

    // ───────────────────────── video.commented ─────────────────────────

    /**
     * video.commented → notify video owner.
     * Skips self-comments.
     */
    @KafkaListener(topics = KafkaTopics.VIDEO_COMMENTED, groupId = "notification-service-group")
    public void handleVideoCommented(VideoCommentedEvent event) {
        try {
            if (event.getVideoOwnerId().equals(event.getCommenterId())) {
                log.debug("Skipping self-comment notification for user {}", event.getVideoOwnerId());
                return;
            }

            NotificationResponse notification = notificationService.createNotification(
                    event.getVideoOwnerId().toString(),
                    NotificationType.VIDEO_COMMENT,
                    event.getCommenterName() + " đã bình luận về video của bạn",
                    event.getCommentContent(),
                    null,
                    "/watch/" + event.getVideoId(),
                    event.getCommenterId().toString(),
                    event.getCommenterName(),
                    event.getCommenterAvatar()
            );

            if (notification != null) {
                wsSender.sendToUser(event.getVideoOwnerId().toString(), notification);
            }
            log.info("Processed VIDEO_COMMENT notification for user {}", event.getVideoOwnerId());
        } catch (Exception e) {
            log.error("Failed to process VIDEO_COMMENTED event (commentId={}): {}",
                    event.getCommentId(), e.getMessage(), e);
        }
    }

    // ───────────────────────── channel.subscribed ─────────────────────────

    /**
     * channel.subscribed → notify channel owner that someone subscribed.
     */
    @KafkaListener(topics = KafkaTopics.CHANNEL_SUBSCRIBED, groupId = "notification-service-group")
    public void handleChannelSubscribed(ChannelSubscribedEvent event) {
        try {
            // ChannelSubscribedEvent carries ownerId since enrichment
            if (event.getOwnerId() == null) {
                log.warn("ChannelSubscribedEvent missing ownerId for channel {} — skipping",
                        event.getChannelId());
                return;
            }

            // Don't notify if owner subscribed to own channel
            if (event.getOwnerId().equals(event.getSubscriberId())) {
                log.debug("Skipping self-subscription notification for user {}", event.getOwnerId());
                return;
            }

            NotificationResponse notification = notificationService.createNotification(
                    event.getOwnerId().toString(),
                    NotificationType.CHANNEL_SUBSCRIBE,
                    "Bạn có người đăng ký mới",
                    "Một người dùng đã đăng ký kênh " + event.getChannelName(),
                    null,
                    "/channel/" + event.getChannelId(),
                    event.getSubscriberId().toString(),
                    null,  // subscriber name not in event
                    null   // subscriber avatar not in event
            );

            if (notification != null) {
                wsSender.sendToUser(event.getOwnerId().toString(), notification);
            }
            log.info("Processed NEW_SUBSCRIBER notification for channel owner {}",
                    event.getOwnerId());
        } catch (Exception e) {
            log.error("Failed to process CHANNEL_SUBSCRIBED event (channelId={}): {}",
                    event.getChannelId(), e.getMessage(), e);
        }
    }

    // ───────────────────────── password.reset.requested ─────────────────────────

    /**
     * password.reset.requested → send reset password email via JavaMail.
     */
    @KafkaListener(topics = KafkaTopics.PASSWORD_RESET_REQUESTED, groupId = "notification-service-group")
    public void handlePasswordResetRequested(PasswordResetRequestedEvent event) {
        try {
            log.info("Received PASSWORD_RESET_REQUESTED event for email {}", event.getEmail());
            emailService.sendPasswordResetEmail(event.getEmail(), event.getOtp(), event.getDisplayName());
            log.info("Successfully queued password reset email for email {}", event.getEmail());
        } catch (Exception e) {
            log.error("Failed to process PASSWORD_RESET_REQUESTED event (email={}): {}",
                    event.getEmail(), e.getMessage(), e);
        }
    }

    // ───────────────────────── email.verification.requested ─────────────────────────

    /**
     * email.verification.requested → send email verification link.
     */
    @KafkaListener(topics = KafkaTopics.EMAIL_VERIFICATION_REQUESTED, groupId = "notification-service-group")
    public void handleEmailVerificationRequested(EmailVerificationRequestedEvent event) {
        try {
            log.info("Received EMAIL_VERIFICATION_REQUESTED event for email {}", event.getEmail());
            emailService.sendVerificationEmail(event.getEmail(), event.getToken(), event.getDisplayName());
            log.info("Successfully queued verification email for email {}", event.getEmail());
        } catch (Exception e) {
            log.error("Failed to process EMAIL_VERIFICATION_REQUESTED event (email={}): {}",
                    event.getEmail(), e.getMessage(), e);
        }
    }
}

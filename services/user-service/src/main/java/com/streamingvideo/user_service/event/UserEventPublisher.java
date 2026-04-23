package com.streamingvideo.user_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.EmailVerificationRequestedEvent;
import com.streamingvideo.common_lib.dto.event.PasswordResetRequestedEvent;
import com.streamingvideo.common_lib.dto.event.UserDeletedEvent;
import com.streamingvideo.common_lib.dto.event.UserProfileUpdatedEvent;
import com.streamingvideo.common_lib.dto.event.UserRegisteredEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class UserEventPublisher {
    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishUserRegistered(UserRegisteredEvent event) {
        kafkaTemplate.send(KafkaTopics.USER_REGISTERED, event.getUserId().toString(), event)
                .whenComplete((result, ex) -> {
                    if (ex != null) {
                        log.error("Failed to publish user.registered event for userId={}", event.getUserId(), ex);
                    } else {
                        log.info("Publishing user.registered event for userId={}", event.getUserId());
                    }
                });
    }

    public void publishUserProfileUpdated(UserProfileUpdatedEvent event) {
        kafkaTemplate.send(KafkaTopics.USER_PROFILE_UPDATED, event.getUserId().toString(), event)
                .whenComplete((result, ex) -> {
                    if (ex != null) {
                        log.error("Failed to publish user.profile.updated event for userId={}", event.getUserId(), ex);
                    } else {
                        log.info("Publishing user.profile.updated event for userId={}", event.getUserId());
                    }
                });
    }

    public void publishUserDeleted(UserDeletedEvent event) {
        kafkaTemplate.send(KafkaTopics.USER_DELETED, event.getUserId().toString(), event)
                .whenComplete((result, ex) -> {
                    if (ex != null) {
                        log.error("Failed to publish user.deleted event for userId={}", event.getUserId(), ex);
                    } else {
                        log.info("Publishing user.deleted event for userId={}", event.getUserId());
                    }
                });
    }

    public void publishEmailVerificationRequested(EmailVerificationRequestedEvent event) {
        kafkaTemplate.send(KafkaTopics.EMAIL_VERIFICATION_REQUESTED, event.getEmail(), event)
                .whenComplete((result, ex) -> {
                    if (ex != null) {
                        log.error("Failed to publish email.verification.requested for email={}", event.getEmail(), ex);
                    } else {
                        log.info("Published email.verification.requested for email={}", event.getEmail());
                    }
                });
    }

    public void publishPasswordResetRequested(PasswordResetRequestedEvent event) {
        kafkaTemplate.send(KafkaTopics.PASSWORD_RESET_REQUESTED, event.getEmail(), event)
                .whenComplete((result, ex) -> {
                    if (ex != null) {
                        log.error("Failed to publish password.reset.requested for email={}", event.getEmail(), ex);
                    } else {
                        log.info("Published password.reset.requested for email={}", event.getEmail());
                    }
                });
    }
}

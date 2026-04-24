package com.streamingvideo.transcoding_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.TranscodeCompletedEvent;
import com.streamingvideo.common_lib.dto.event.TranscodeFailedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Publish transcode.completed hoặc transcode.failed events lên Kafka.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TranscodeEventPublisher {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishCompleted(TranscodeCompletedEvent event) {
        event.setEventType("TRANSCODE_COMPLETED");
        event.setSource("transcoding-service");
        event.setTimestamp(LocalDateTime.now());
        event.setEventId(UUID.randomUUID().toString());

        kafkaTemplate.send(KafkaTopics.TRANSCODE_COMPLETED,
                event.getVideoId().toString(), event);

        log.info("Published transcode.completed for videoId={}", event.getVideoId());
    }

    public void publishFailed(UUID videoId, String errorMessage) {
        TranscodeFailedEvent event = TranscodeFailedEvent.builder()
                .videoId(videoId)
                .errorMessage(errorMessage)
                .errorCode("TRANSCODE_ERROR")
                .eventType("TRANSCODE_FAILED")
                .source("transcoding-service")
                .timestamp(LocalDateTime.now())
                .eventId(UUID.randomUUID().toString())
                .build();

        kafkaTemplate.send(KafkaTopics.TRANSCODE_FAILED,
                videoId.toString(), event);

        log.warn("Published transcode.failed for videoId={}: {}", videoId, errorMessage);
    }
}

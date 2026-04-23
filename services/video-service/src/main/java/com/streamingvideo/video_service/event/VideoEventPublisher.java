package com.streamingvideo.video_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.VideoDeletedEvent;
import com.streamingvideo.common_lib.dto.event.VideoMetadataUpdatedEvent;
import com.streamingvideo.common_lib.dto.event.VideoUploadedEvent;
import com.streamingvideo.video_service.entity.Video;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class VideoEventPublisher {
    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishVideoUploaded(Video video, String rawFileKey, String contentType) {
        VideoUploadedEvent event = VideoUploadedEvent.builder()
                .eventId(UUID.randomUUID().toString())
                .eventType("VIDEO_UPLOADED")
                .source("video-service")
                .timestamp(LocalDateTime.now())
                .videoId(video.getId())
                .userId(video.getUserId())
                .channelId(video.getChannelId())
                .title(video.getTitle())
                .rawFileKey(rawFileKey)
                .fileSize(video.getFileSize())
                .contentType(contentType)
                .build();
        kafkaTemplate.send(KafkaTopics.VIDEO_UPLOADED, video.getId().toString(), event)
                .whenComplete((r, e) -> {
                    if (e != null) {
                        log.error("Failed to publish video.uploaded event ", e);
                    } else {
                        log.info("Publish video.uploaded event successfully");
                    }
                });
    }

    public void publishVideoMetadataUpdated(Video video) {
        VideoMetadataUpdatedEvent event = VideoMetadataUpdatedEvent.builder()
                .eventId(UUID.randomUUID().toString())
                .eventType("VIDEO_METADATA_UPDATED")
                .source("video-service")
                .timestamp(LocalDateTime.now())
                .videoId(video.getId())
                .title(video.getTitle())
                .description(video.getDescription())
                .build();
        kafkaTemplate.send(KafkaTopics.VIDEO_METADATA_UPDATED, video.getId().toString(), event)
                .whenComplete((r, e) -> {
                    if (e != null) {
                        log.error("Failed to publish video.metadata.updated event ", e);
                    } else {
                        log.info("Publish video.metadata.updated event successfully");
                    }
                });
    }

    public void publishVideoDeleted(Video video) {
        VideoDeletedEvent event = VideoDeletedEvent.builder()
                .eventId(UUID.randomUUID().toString())
                .eventType("VIDEO_DELETED")
                .source("video-service")
                .timestamp(LocalDateTime.now())
                .videoId(video.getId())
                .userId(video.getUserId())
                .channelId(video.getChannelId())
                .build();
        kafkaTemplate.send(KafkaTopics.VIDEO_DELETED, video.getId().toString(), event)
                .whenComplete((r, e) -> {
                    if (e != null) {
                        log.error("Failed to publish video.deleted event ", e);
                    } else {
                        log.info("Publish video.deleted event successfully");
                    }
                });
    }
}

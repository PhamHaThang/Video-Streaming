package com.streamingvideo.video_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.VideoDeletedEvent;
import com.streamingvideo.common_lib.dto.event.VideoMetadataUpdatedEvent;
import com.streamingvideo.common_lib.dto.event.VideoUploadedEvent;
import com.streamingvideo.video_service.client.ChannelClient;
import com.streamingvideo.video_service.client.ChannelSnapshotResponse;
import com.streamingvideo.video_service.config.VideoProperties;
import com.streamingvideo.video_service.entity.Tag;
import com.streamingvideo.video_service.entity.Video;
import com.streamingvideo.video_service.service.MinioStorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class VideoEventPublisher {
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final ChannelClient channelClient;
    private final MinioStorageService minioStorageService;
    private final VideoProperties videoProperties;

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
        // Resolve channel info (name + avatar) via Feign call
        String channelName = null;
        String channelAvatarUrl = null;
        if (video.getChannelId() != null) {
            try {
                var result = channelClient.getChannelSnapshots(List.of(video.getChannelId()));
                if (result.getBody() != null) {
                    ChannelSnapshotResponse snap = result.getBody().get(video.getChannelId());
                    if (snap != null) {
                        channelName = snap.getChannelName();
                        channelAvatarUrl = snap.getAvatarUrl();
                    }
                }
            } catch (Exception e) {
                log.warn("Could not fetch channel info for channelId={}: {}", video.getChannelId(), e.getMessage());
            }
        }

        // Generate presigned thumbnail URL
        String thumbnailUrl = null;
        if (video.getThumbnailKey() != null) {
            try {
                thumbnailUrl = minioStorageService.getPresignedUrl(
                        videoProperties.getMinio().getThumbnailBucket(),
                        video.getThumbnailKey(),
                        Duration.ofHours(24));
            } catch (Exception e) {
                log.warn("Could not generate thumbnail URL for videoId={}: {}", video.getId(), e.getMessage());
            }
        }

        // Resolve tags
        List<String> tagNames = video.getTags() != null
                ? video.getTags().stream().map(Tag::getName).toList()
                : List.of();

        // Resolve category name
        String categoryName = video.getCategory() != null
                ? video.getCategory().getName()
                : null;

        VideoMetadataUpdatedEvent event = VideoMetadataUpdatedEvent.builder()
                .eventId(UUID.randomUUID().toString())
                .eventType("VIDEO_METADATA_UPDATED")
                .source("video-service")
                .timestamp(LocalDateTime.now())
                .videoId(video.getId())
                .title(video.getTitle())
                .description(video.getDescription())
                .slug(video.getSlug())
                .category(categoryName)
                .tags(tagNames)
                .channelId(video.getChannelId())
                .channelName(channelName)
                .channelAvatarUrl(channelAvatarUrl)
                .thumbnailUrl(thumbnailUrl)
                .duration(video.getDuration() != null ? video.getDuration() : 0)
                .viewCount(video.getViewCount() != null ? video.getViewCount() : 0L)
                .likeCount(video.getLikeCount() != null ? video.getLikeCount() : 0)
                .publishedAt(video.getPublishedAt())
                .build();
        kafkaTemplate.send(KafkaTopics.VIDEO_METADATA_UPDATED, video.getId().toString(), event)
                .whenComplete((r, e) -> {
                    if (e != null) {
                        log.error("Failed to publish video.metadata.updated event ", e);
                    } else {
                        log.info("Publish video.metadata.updated event successfully for videoId={}", video.getId());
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


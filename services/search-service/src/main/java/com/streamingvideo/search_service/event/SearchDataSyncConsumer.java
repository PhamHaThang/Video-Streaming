package com.streamingvideo.search_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.ChannelCreatedEvent;
import com.streamingvideo.common_lib.dto.event.VideoDeletedEvent;
import com.streamingvideo.common_lib.dto.event.VideoMetadataUpdatedEvent;
import com.streamingvideo.search_service.document.ChannelDocument;
import com.streamingvideo.search_service.document.VideoDocument;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.time.ZoneOffset;

@Slf4j
@Component
@RequiredArgsConstructor
public class SearchDataSyncConsumer {

    private final ElasticsearchOperations elasticsearchOperations;

    /**
     * Consume video.metadata.updated → index/update video in Elasticsearch.
     */
    @KafkaListener(topics = KafkaTopics.VIDEO_METADATA_UPDATED, groupId = "search-service-group")
    public void handleVideoMetadataUpdated(VideoMetadataUpdatedEvent event) {
        try {
            VideoDocument doc = VideoDocument.builder()
                    .videoId(event.getVideoId().toString())
                    .title(event.getTitle())
                    .description(event.getDescription())
                    .category(event.getCategory())
                    .tags(event.getTags())
                    .channelId(event.getChannelId().toString())
                    .channelName(event.getChannelName())
                    .duration(event.getDuration())
                    .viewCount(event.getViewCount())
                    .likeCount(event.getLikeCount())
                    .publishedAt(event.getPublishedAt() != null
                            ? event.getPublishedAt().toInstant(ZoneOffset.UTC)
                            : null)
                    .build();

            elasticsearchOperations.save(doc);
            log.info("Indexed video in Elasticsearch: videoId={}", event.getVideoId());
        } catch (Exception e) {
            log.error("Failed to index video {}: {}", event.getVideoId(), e.getMessage(), e);
        }
    }

    /**
     * Consume video.deleted → remove video from Elasticsearch.
     */
    @KafkaListener(topics = KafkaTopics.VIDEO_DELETED, groupId = "search-service-group")
    public void handleVideoDeleted(VideoDeletedEvent event) {
        try {
            String videoId = event.getVideoId().toString();
            elasticsearchOperations.delete(videoId, VideoDocument.class);
            log.info("Deleted video from Elasticsearch: videoId={}", videoId);
        } catch (Exception e) {
            log.error("Failed to delete video {}: {}", event.getVideoId(), e.getMessage(), e);
        }
    }

    /**
     * Consume channel.created → index channel in Elasticsearch.
     */
    @KafkaListener(topics = KafkaTopics.CHANNEL_CREATED, groupId = "search-service-group")
    public void handleChannelCreated(ChannelCreatedEvent event) {
        try {
            ChannelDocument doc = ChannelDocument.builder()
                    .channelId(event.getChannelId())
                    .channelName(event.getChannelName())
                    .subscriberCount(0L)
                    .totalViews(0L)
                    .isVerified(false)
                    .build();

            elasticsearchOperations.save(doc);
            log.info("Indexed channel in Elasticsearch: channelId={}", event.getChannelId());
        } catch (Exception e) {
            log.error("Failed to index channel {}: {}", event.getChannelId(), e.getMessage(), e);
        }
    }
}

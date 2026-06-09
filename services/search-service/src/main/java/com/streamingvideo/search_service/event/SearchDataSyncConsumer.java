package com.streamingvideo.search_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.*;
import com.streamingvideo.search_service.document.ChannelDocument;
import com.streamingvideo.search_service.document.VideoDocument;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.elasticsearch.client.elc.NativeQuery;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.SearchHit;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.time.ZoneOffset;
import java.util.List;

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
                    .slug(event.getSlug())
                    .category(event.getCategory())
                    .tags(event.getTags())
                    .channelId(event.getChannelId() != null ? event.getChannelId().toString() : null)
                    .channelName(event.getChannelName())
                    .channelAvatarUrl(event.getChannelAvatarUrl())
                    .thumbnailUrl(event.getThumbnailUrl())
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

    /**
     * Consume channel.updated → update channel and its videos in Elasticsearch.
     */
    @KafkaListener(topics = KafkaTopics.CHANNEL_UPDATED, groupId = "search-service-group")
    public void handleChannelUpdated(ChannelUpdatedEvent event) {
        try {
            // 1. Update ChannelDocument
            ChannelDocument doc = elasticsearchOperations.get(event.getChannelId(), ChannelDocument.class);
            if (doc == null) {
                doc = ChannelDocument.builder()
                        .channelId(event.getChannelId())
                        .subscriberCount(0L)
                        .totalViews(0L)
                        .build();
            }
            doc.setChannelName(event.getChannelName());
            doc.setHandle(event.getHandle());
            doc.setDescription(event.getDescription());
            doc.setAvatarUrl(event.getAvatarUrl());
            if (event.getIsVerified() != null) {
                doc.setIsVerified(event.getIsVerified());
            }
            if (event.getSubscriberCount() != null) {
                doc.setSubscriberCount(event.getSubscriberCount());
            }
            if (event.getTotalViews() != null) {
                doc.setTotalViews(event.getTotalViews());
            }

            elasticsearchOperations.save(doc);
            log.info("Updated channel in Elasticsearch: channelId={}", event.getChannelId());

            // 2. Update all VideoDocuments belonging to this channel to keep denormalized fields in sync
            NativeQuery query = NativeQuery.builder()
                    .withQuery(q -> q.term(t -> t.field("channelId").value(event.getChannelId())))
                    .withPageable(PageRequest.of(0, 10000))
                    .build();

            SearchHits<VideoDocument> videoHits = elasticsearchOperations.search(query, VideoDocument.class);
            List<VideoDocument> videosToUpdate = videoHits.stream()
                    .map(SearchHit::getContent)
                    .peek(video -> {
                        video.setChannelName(event.getChannelName());
                        video.setChannelAvatarUrl(event.getAvatarUrl());
                    })
                    .toList();

            if (!videosToUpdate.isEmpty()) {
                elasticsearchOperations.save(videosToUpdate);
                log.info("Updated {} videos in Elasticsearch for channelId={}", videosToUpdate.size(), event.getChannelId());
            }
        } catch (Exception e) {
            log.error("Failed to update channel {} and its videos: {}", event.getChannelId(), e.getMessage(), e);
        }
    }

    /**
     * Consume channel.subscribed → increment subscriber count in Elasticsearch.
     */
    @KafkaListener(topics = KafkaTopics.CHANNEL_SUBSCRIBED, groupId = "search-service-group")
    public void handleChannelSubscribed(ChannelSubscribedEvent event) {
        try {
            String channelId = event.getChannelId().toString();
            ChannelDocument doc = elasticsearchOperations.get(channelId, ChannelDocument.class);
            if (doc != null) {
                long currentCount = doc.getSubscriberCount() != null ? doc.getSubscriberCount() : 0L;
                doc.setSubscriberCount(currentCount + 1);
                elasticsearchOperations.save(doc);
                log.info("Incremented subscriber count for channelId={}: newCount={}", channelId, doc.getSubscriberCount());
            } else {
                log.warn("Channel document not found in Elasticsearch for subscribe event: channelId={}", channelId);
            }
        } catch (Exception e) {
            log.error("Failed to handle channel subscribed for channel {}: {}", event.getChannelId(), e.getMessage(), e);
        }
    }

    /**
     * Consume channel.unsubscribed → decrement subscriber count in Elasticsearch.
     */
    @KafkaListener(topics = KafkaTopics.CHANNEL_UNSUBSCRIBED, groupId = "search-service-group")
    public void handleChannelUnsubscribed(ChannelUnsubscribedEvent event) {
        try {
            String channelId = event.getChannelId().toString();
            ChannelDocument doc = elasticsearchOperations.get(channelId, ChannelDocument.class);
            if (doc != null) {
                long currentCount = doc.getSubscriberCount() != null ? doc.getSubscriberCount() : 0L;
                long newCount = Math.max(0, currentCount - 1);
                doc.setSubscriberCount(newCount);
                elasticsearchOperations.save(doc);
                log.info("Decremented subscriber count for channelId={}: newCount={}", channelId, doc.getSubscriberCount());
            } else {
                log.warn("Channel document not found in Elasticsearch for unsubscribe event: channelId={}", channelId);
            }
        } catch (Exception e) {
            log.error("Failed to handle channel unsubscribed for channel {}: {}", event.getChannelId(), e.getMessage(), e);
        }
    }

    /**
     * Consume view.recorded → increment viewCount in Elasticsearch.
     */
    @KafkaListener(topics = KafkaTopics.VIEW_RECORDED, groupId = "search-service-group")
    public void handleViewRecorded(ViewRecordedEvent event) {
        if (event == null || event.getVideoId() == null) return;
        try {
            String videoId = event.getVideoId().toString();
            VideoDocument doc = elasticsearchOperations.get(videoId, VideoDocument.class);
            if (doc != null) {
                long current = doc.getViewCount() != null ? doc.getViewCount() : 0L;
                doc.setViewCount(current + 1);
                elasticsearchOperations.save(doc);
                log.debug("Incremented ES viewCount for videoId={}: newCount={}", videoId, doc.getViewCount());
            }
        } catch (Exception e) {
            log.error("Failed to update ES viewCount for videoId={}: {}", event.getVideoId(), e.getMessage());
        }
    }

    /**
     * Consume reaction.changed → update likeCount in Elasticsearch.
     */
    @KafkaListener(topics = KafkaTopics.REACTION_CHANGED, groupId = "search-service-group")
    public void handleReactionChanged(ReactionChangedEvent event) {
        if (event == null || event.getVideoId() == null || event.getReaction() == null) return;
        try {
            String current  = event.getReaction();
            String previous = event.getPreviousReaction() != null ? event.getPreviousReaction() : "NONE";

            // likeDelta = (current==LIKE ? 1 : 0) - (previous==LIKE ? 1 : 0)
            int likeDelta = ("LIKE".equals(current) ? 1 : 0) - ("LIKE".equals(previous) ? 1 : 0);
            if (likeDelta == 0) return;

            String videoId = event.getVideoId().toString();
            VideoDocument doc = elasticsearchOperations.get(videoId, VideoDocument.class);
            if (doc != null) {
                int updated = Math.max(0, (doc.getLikeCount() != null ? doc.getLikeCount() : 0) + likeDelta);
                doc.setLikeCount(updated);
                elasticsearchOperations.save(doc);
                log.debug("Updated ES likeCount for videoId={}: delta={} newCount={}", videoId, likeDelta, updated);
            }
        } catch (Exception e) {
            log.error("Failed to update ES likeCount for videoId={}: {}", event.getVideoId(), e.getMessage());
        }
    }
}

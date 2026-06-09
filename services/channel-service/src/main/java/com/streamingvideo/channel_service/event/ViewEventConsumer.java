package com.streamingvideo.channel_service.event;

import com.streamingvideo.channel_service.repository.ChannelRepository;
import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.VideoUploadedEvent;
import com.streamingvideo.common_lib.dto.event.ViewRecordedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Lắng nghe view.recorded → cập nhật total_views của channel trong Postgres.
 *
 * Dùng in-memory cache videoId→channelId (được populate bởi video.uploaded events).
 * Pattern tương tự VideoChannelCache trong analytics-service.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ViewEventConsumer {

    private final ChannelRepository channelRepository;

    /** videoId → channelId cache, populated from video.uploaded events */
    private final Map<UUID, UUID> videoChannelCache = new ConcurrentHashMap<>();

    /**
     * Cache the videoId→channelId mapping từ video.uploaded event.
     * Đây là cùng consumer group với VideoEventConsumer nên không conflict.
     */
    @KafkaListener(topics = KafkaTopics.VIDEO_UPLOADED, groupId = "channel-service-view-group")
    public void cacheVideoChannelMapping(VideoUploadedEvent event) {
        if (event != null && event.getVideoId() != null && event.getChannelId() != null) {
            videoChannelCache.put(event.getVideoId(), event.getChannelId());
            log.debug("Cached video→channel mapping: {} → {}", event.getVideoId(), event.getChannelId());
        }
    }

    @KafkaListener(topics = KafkaTopics.VIEW_RECORDED, groupId = "channel-service-group")
    @Transactional
    public void handleViewRecorded(ViewRecordedEvent event) {
        if (event == null || event.getVideoId() == null) {
            log.warn("Received null or invalid ViewRecordedEvent");
            return;
        }
        try {
            UUID channelId = videoChannelCache.get(event.getVideoId());
            if (channelId == null) {
                // Fallback: không có mapping trong cache (service vừa restart)
                // Bỏ qua — sẽ capture lại sau khi có video.uploaded event mới
                log.debug("No channel cache for videoId={}, skipping totalViews update", event.getVideoId());
                return;
            }
            channelRepository.incrementTotalViews(channelId);
            log.debug("Incremented totalViews for channelId={}", channelId);
        } catch (Exception e) {
            log.error("Failed to increment totalViews for videoId={}: {}", event.getVideoId(), e.getMessage(), e);
        }
    }
}

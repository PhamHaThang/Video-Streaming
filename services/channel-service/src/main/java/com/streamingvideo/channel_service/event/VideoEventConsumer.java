package com.streamingvideo.channel_service.event;

import com.streamingvideo.channel_service.repository.ChannelRepository;
import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.VideoDeletedEvent;
import com.streamingvideo.common_lib.dto.event.VideoUploadedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Component
@RequiredArgsConstructor
public class VideoEventConsumer {

    private final ChannelRepository channelRepository;

    @KafkaListener(topics = KafkaTopics.VIDEO_UPLOADED, groupId = "channel-service-group")
    @Transactional
    public void handleVideoUploaded(VideoUploadedEvent event) {
        log.info("Received video.uploaded event for videoId={}, channelId={}", event.getVideoId(), event.getChannelId());
        try {
            if (event.getChannelId() != null) {
                channelRepository.incrementVideoCount(event.getChannelId());
                log.info("Incremented video count for channelId={}", event.getChannelId());
            }
        } catch (Exception e) {
            log.error("Failed to process video.uploaded event for videoId={}", event.getVideoId(), e);
        }
    }

    @KafkaListener(topics = KafkaTopics.VIDEO_DELETED, groupId = "channel-service-group")
    @Transactional
    public void handleVideoDeleted(VideoDeletedEvent event) {
        log.info("Received video.deleted event for videoId={}, channelId={}", event.getVideoId(), event.getChannelId());
        try {
            if (event.getChannelId() != null) {
                channelRepository.decrementVideoCount(event.getChannelId());
                log.info("Decremented video count for channelId={}", event.getChannelId());
            }
        } catch (Exception e) {
            log.error("Failed to process video.deleted event for videoId={}", event.getVideoId(), e);
        }
    }
}

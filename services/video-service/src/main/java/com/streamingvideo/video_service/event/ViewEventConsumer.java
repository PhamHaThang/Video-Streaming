package com.streamingvideo.video_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.ViewRecordedEvent;
import com.streamingvideo.video_service.repository.VideoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Component
@RequiredArgsConstructor
public class ViewEventConsumer {

    private final VideoRepository videoRepository;

    /**
     * Lắng nghe sự kiện view.recorded từ reaction-service.
     * Mỗi khi có lượt xem hợp lệ (đã qua dedup), tăng viewCount trong DB.
     */
    @KafkaListener(topics = KafkaTopics.VIEW_RECORDED, groupId = "video-service-group")
    @Transactional
    public void handleViewRecorded(ViewRecordedEvent event) {
        if (event == null || event.getVideoId() == null) {
            log.warn("Received null or invalid ViewRecordedEvent");
            return;
        }

        log.info("Received view.recorded for videoId={}, userId={}", event.getVideoId(), event.getUserId());

        try {
            videoRepository.incrementViewCount(event.getVideoId());
            log.info("Incremented viewCount for videoId={}", event.getVideoId());
        } catch (Exception e) {
            log.error("Failed to increment viewCount for videoId={}: {}", event.getVideoId(), e.getMessage(), e);
            // Không re-throw để tránh Kafka retry loop gây double count
        }
    }
}

package com.streamingvideo.transcoding_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.VideoUploadedEvent;
import com.streamingvideo.transcoding_service.service.TranscodingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;

/**
 * Kafka consumer cho video transcoding.
 * Consume "video.uploaded" events, trigger FFmpeg transcoding pipeline,
 * và publish kết quả (completed/failed) về Kafka.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class VideoTranscodeConsumer {

    private final TranscodingService transcodingService;

    @KafkaListener(topics = KafkaTopics.VIDEO_UPLOADED, groupId = "transcoding-service-group", containerFactory = "kafkaListenerContainerFactory")
    public void handleVideoUploaded(ConsumerRecord<String, VideoUploadedEvent> record,
            Acknowledgment ack) {
        VideoUploadedEvent event = record.value();
        log.info("Received video.uploaded event: videoId={}, rawFileKey={}",
                event.getVideoId(), event.getRawFileKey());

        try {
            // Execute transcoding pipeline
            transcodingService.transcodeVideo(event);

            // Acknowledge only after successful processing
            ack.acknowledge();
            log.info("Transcoding completed for videoId={}", event.getVideoId());

        } catch (Exception e) {
            log.error("Transcoding FAILED for videoId={}: {}",
                    event.getVideoId(), e.getMessage(), e);

            // Publish failure event (không retry — manual intervention needed)
            transcodingService.publishFailure(event.getVideoId(), e.getMessage());

            // Commit để không re-process lỗi liên tục
            ack.acknowledge();
        }
    }
}

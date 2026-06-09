package com.streamingvideo.video_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.TranscodeCompletedEvent;
import com.streamingvideo.common_lib.dto.event.TranscodeFailedEvent;
import com.streamingvideo.video_service.entity.Video;
import com.streamingvideo.video_service.entity.enums.VideoStatus;
import com.streamingvideo.video_service.repository.VideoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Component
@RequiredArgsConstructor
public class TranscodeEventConsumer {
    private final VideoRepository videoRepository;
    private final VideoEventPublisher videoEventPublisher;

    @KafkaListener(topics = KafkaTopics.TRANSCODE_COMPLETED, groupId = "video-service-group")
    @Transactional
    public void handleTranscodeCompleted(TranscodeCompletedEvent event) {
        log.info("Received transcode.completed for videoId={}", event.getVideoId());
        videoRepository.findById(event.getVideoId()).ifPresent(video -> {
            if (video.getStatus() == VideoStatus.READY) {
                log.warn("Video {} already READY, skipping", event.getVideoId());
                return;
            }
            video.setStatus(VideoStatus.READY);
            video.setHlsKey(event.getHlsKey());
            video.setDuration(event.getDuration());
            video.setResolution(event.getResolution());
            video.setPublishedAt(LocalDateTime.now());
            video.setThumbnailKey(event.getThumbnailKey());
            Video savedVideo = videoRepository.save(video);

            // Publish metadata updated event so search-service indexes this video
            try {
                videoEventPublisher.publishVideoMetadataUpdated(savedVideo);
                log.info("Published video.metadata.updated for newly transcoded videoId={}", event.getVideoId());
            } catch (Exception e) {
                log.error("Failed to publish search index event for videoId={}: {}", event.getVideoId(), e.getMessage(), e);
            }

            log.info("Video {} status updated to READY", event.getVideoId());
        });
    }

    @KafkaListener(topics = KafkaTopics.TRANSCODE_FAILED, groupId = "video-service-group")
    @Transactional
    public void handleTranscodeFailed(TranscodeFailedEvent event) {
        log.error("Transcode FAILED for videoId={}: {}", event.getVideoId(), event.getErrorMessage());

        videoRepository.findById(event.getVideoId()).ifPresent(video -> {
            video.setStatus(VideoStatus.FAILED);
            videoRepository.save(video);
        });
    }
}


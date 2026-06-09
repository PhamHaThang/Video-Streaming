package com.streamingvideo.video_service.event;

import com.streamingvideo.common_lib.constant.KafkaTopics;
import com.streamingvideo.common_lib.dto.event.UserDeletedEvent;
import com.streamingvideo.video_service.entity.Video;
import com.streamingvideo.video_service.repository.VideoRepository;
import com.streamingvideo.video_service.service.VideoService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class UserEventConsumer {

    private final VideoRepository videoRepository;
    private final VideoService videoService;

    @KafkaListener(topics = KafkaTopics.USER_DELETED, groupId = "video-service-group")
    public void handleUserDeletedEvent(UserDeletedEvent event) {
        try {
            UUID userId = event.getUserId();
            log.info("Received user.deleted event for userId: {}", userId);

            List<Video> userVideos = videoRepository.findAllByUserId(userId);
            if (userVideos.isEmpty()) {
                log.info("No videos found for deleted userId: {}", userId);
                return;
            }

            int deletedCount = 0;
            for (Video video : userVideos) {
                try {
                    videoService.deleteVideo(video.getId(), userId);
                    deletedCount++;
                } catch (Exception e) {
                    log.error("Failed to delete videoId={} for deleted userId={}", video.getId(), userId, e);
                }
            }
            log.info("Successfully deleted {}/{} videos for deleted userId={}", deletedCount, userVideos.size(), userId);
        } catch (Exception e) {
            log.error("Failed to process user.deleted event: {}", event, e);
        }
    }
}

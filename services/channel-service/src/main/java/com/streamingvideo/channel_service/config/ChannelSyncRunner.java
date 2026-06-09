package com.streamingvideo.channel_service.config;

import com.streamingvideo.channel_service.entity.Channel;
import com.streamingvideo.channel_service.event.ChannelEventPublisher;
import com.streamingvideo.channel_service.repository.ChannelRepository;
import com.streamingvideo.common_lib.dto.event.ChannelUpdatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@Order(2)
@RequiredArgsConstructor
public class ChannelSyncRunner implements CommandLineRunner {

    private final ChannelRepository channelRepository;
    private final ChannelEventPublisher channelEventPublisher;

    @Override
    public void run(String... args) {
        try {
            log.info("=== ChannelSyncRunner: Synchronizing all channels to Elasticsearch ===");
            List<Channel> channels = channelRepository.findAll();
            for (Channel channel : channels) {
                channelEventPublisher.publishChannelUpdatedEvent(ChannelUpdatedEvent.builder()
                        .channelId(channel.getId().toString())
                        .channelName(channel.getChannelName())
                        .handle(channel.getHandle())
                        .description(channel.getDescription())
                        .avatarUrl(channel.getAvatarUrl())
                        .isVerified(channel.getIsVerified())
                        .subscriberCount(channel.getSubscriberCount())
                        .totalViews(channel.getTotalViews())
                        .build());
            }
            log.info("=== ChannelSyncRunner: Successfully published synchronization events for {} channels ===", channels.size());
        } catch (Exception e) {
            log.error("ChannelSyncRunner: Failed to synchronize channels: {}", e.getMessage(), e);
        }
    }
}

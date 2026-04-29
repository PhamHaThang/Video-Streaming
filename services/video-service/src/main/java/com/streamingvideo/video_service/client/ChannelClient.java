package com.streamingvideo.video_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;
import java.util.UUID;

@FeignClient(name = "channel-service", path = "/internal/api/v1/subscriptions")
public interface ChannelClient {

    @GetMapping("/users/{userId}/channels")
    ResponseEntity<List<UUID>> getSubscribedChannelIds(@PathVariable("userId") UUID userId);
}

package com.streamingvideo.video_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@FeignClient(name = "channel-service")
public interface ChannelClient {

    @GetMapping("/internal/api/v1/subscriptions/users/{userId}/channels")
    ResponseEntity<List<UUID>> getSubscribedChannelIds(@PathVariable("userId") UUID userId);

    @GetMapping("/internal/api/v1/channels/{channelId}/check-ownership")
    ResponseEntity<Boolean> checkOwnership(@PathVariable("channelId") UUID channelId, @RequestParam("userId") UUID userId);

    @PostMapping("/internal/api/v1/channels/snapshots")
    ResponseEntity<Map<UUID, ChannelSnapshotResponse>> getChannelSnapshots(@RequestBody List<UUID> channelIds);
}

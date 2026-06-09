package com.streamingvideo.channel_service.controller;

import com.streamingvideo.channel_service.service.ChannelService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/internal/api/v1/channels")
@RequiredArgsConstructor
public class InternalChannelController {

    private final ChannelService channelService;

    @GetMapping("/{channelId}/check-ownership")
    public ResponseEntity<Boolean> checkOwnership(@PathVariable("channelId") UUID channelId, @RequestParam("userId") UUID userId) {
        return ResponseEntity.ok(channelService.isChannelOwner(channelId, userId));
    }

    /**
     * Batch fetch channel snapshots (channelId → {channelName, avatarUrl}).
     * Used by video-service to enrich video responses with channel info.
     */
    @PostMapping("/snapshots")
    public ResponseEntity<Map<UUID, ChannelSnapshotDto>> getSnapshots(@RequestBody List<UUID> channelIds) {
        Map<UUID, ChannelSnapshotDto> snapshots = channelService.getChannelSnapshots(channelIds);
        return ResponseEntity.ok(snapshots);
    }

    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class ChannelSnapshotDto {
        private UUID channelId;
        private String channelName;
        private String avatarUrl;
    }
}

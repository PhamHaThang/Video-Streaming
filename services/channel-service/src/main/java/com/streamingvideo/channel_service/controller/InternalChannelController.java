package com.streamingvideo.channel_service.controller;

import com.streamingvideo.channel_service.service.ChannelService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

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
}

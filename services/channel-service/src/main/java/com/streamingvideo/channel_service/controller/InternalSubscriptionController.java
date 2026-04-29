package com.streamingvideo.channel_service.controller;

import com.streamingvideo.channel_service.service.SubscriptionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/internal/api/v1/subscriptions")
@RequiredArgsConstructor
public class InternalSubscriptionController {

    private final SubscriptionService subscriptionService;

    @GetMapping("/users/{userId}/channels")
    public ResponseEntity<List<UUID>> getSubscribedChannelIds(@PathVariable UUID userId) {
        return ResponseEntity.ok(subscriptionService.getSubscribedChannelIds(userId));
    }
}

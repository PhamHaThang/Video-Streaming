package com.streamingvideo.api_gateway.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Fallback controller khi downstream service khong kha dung.
 *
 * <p>
 * Circuit Breaker se redirect toi day khi service gap loi.
 * Route trong application.yml su dung: fallbackUri:
 * forward:/fallback/service-unavailable
 *
 * @author Streaming Video Team
 * @since 1.0.0
 */
@RestController
@RequestMapping("/fallback")
public class FallbackController {

    @GetMapping("/service-unavailable")
    public ResponseEntity<Map<String, Object>> serviceUnavailable() {
        return ResponseEntity
                .status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of(
                        "status", "ERROR",
                        "code", "SERVICE_UNAVAILABLE",
                        "message", "Dich vu tam thoi khong kha dung. Vui long thu lai sau.",
                        "timestamp", LocalDateTime.now().toString()));
    }
}

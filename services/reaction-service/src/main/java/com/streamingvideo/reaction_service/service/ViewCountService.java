package com.streamingvideo.reaction_service.service;

import com.streamingvideo.common_lib.dto.event.ViewRecordedEvent;
import com.streamingvideo.reaction_service.entity.VideoView;
import com.streamingvideo.reaction_service.event.ReactionEventPublisher;
import com.streamingvideo.reaction_service.repository.VideoViewRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;
import java.util.UUID;

/**
 * ViewCountService quản lý số lượng view của video và tránh trùng lặp.
 * Quy tắc đếm view:
 * - Authenticated user: 1 view per user per video per 30 phút
 * - Anonymous user: 1 view per IP per video per 30 phút
 *
 * <p>
 * Deduplication key pattern:
 * Key: view:dedup:{videoId}
 * Members: userId hoặc ip:{ip_hash}
 * TTL: 1800 seconds
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ViewCountService {
    private final StringRedisTemplate redisTemplate;
    private final VideoViewRepository viewRepository;
    private final ReactionEventPublisher eventPublisher;

    private static final String DEDUP_PREFIX = "view:dedup:";
    private static final long DEDUP_TTL_SECONDS = 1800; // 30 phút

    /**
     * Record video view với deduplication logic.
     *
     * @return true nếu view được tính, false nếu bị deduped
     */
    public boolean recordView(UUID videoId, UUID userId, String ipAddress) {
        String dedupKey = DEDUP_PREFIX + videoId;
        String member = (userId != null) ? userId.toString() : "ip:" + hashIp(ipAddress);

        Long added = redisTemplate.opsForSet().add(dedupKey, member);
        redisTemplate.expire(dedupKey, Duration.ofSeconds(DEDUP_TTL_SECONDS));

        if (added == null || added == 0) {
            return false; // Đã tồn tại, không tính view
        }

        String countKey = "video:view_count:" + videoId;
        redisTemplate.opsForValue().increment(countKey);

        viewRepository.save(VideoView.builder()
                .videoId(videoId)
                .userId(userId)
                .ipAddress(ipAddress)
                .build());

        eventPublisher.publishViewRecordedEvent(ViewRecordedEvent.builder()
                .videoId(videoId)
                .userId(userId)
                .build());

        log.info("View recorded: videoId={}, userId={}", videoId, userId);
        return true;
    }

    public long getViewCount(UUID videoId) {
        String val = redisTemplate.opsForValue().get("video:view_count:" + videoId);
        return val != null ? Long.parseLong(val) : 0;
    }

    private String hashIp(String ipAddress) {
        if (ipAddress == null || ipAddress.isEmpty()) {
            return "unknown";
        }
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(ipAddress.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash).substring(0, 16);
        } catch (NoSuchAlgorithmException e) {
            log.error("SHA-256 not available", e);
            return ipAddress;
        }
    }
}

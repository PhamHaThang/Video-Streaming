package com.streamingvideo.reaction_service.service;

import com.streamingvideo.reaction_service.entity.enums.ReactionType;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * ReactionCountService dungf để quản lý số lượng like và dislike của video.
 * Nó sẽ cung cấp các phương thức để cập nhật và truy xuất số lượng like/dislike cho mỗi video.
 * Key pattern:
 * - video:like_count:{videoId}   → BIGINT
 * - video:dislike_count:{videoId} → BIGINT
 */
@Service
@RequiredArgsConstructor
public class ReactionCountService {
    private final StringRedisTemplate redisTemplate;

    public void increment(UUID videoId, ReactionType type) {
        redisTemplate.opsForValue().increment(getKey(videoId, type));
    }

    public void decrement(UUID videoId, ReactionType type) {
        redisTemplate.opsForValue().decrement(getKey(videoId, type));
    }

    public long getCount(UUID videoId, ReactionType type) {
        String countStr = redisTemplate.opsForValue().get(getKey(videoId, type));
        return countStr != null ? Long.parseLong(countStr) : 0L;
    }

    public long getLikeCount(UUID videoId) {
        return getCount(videoId, ReactionType.LIKE);
    }

    public long getDislikeCount(UUID videoId) {
        return getCount(videoId, ReactionType.DISLIKE);
    }

    private String getKey(UUID videoId, ReactionType type) {
        return "video:" + type.name().toLowerCase() + "_count:" + videoId;
    }
}

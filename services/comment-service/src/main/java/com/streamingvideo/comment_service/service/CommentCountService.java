package com.streamingvideo.comment_service.service;


import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/**
 * CommentCountService sử dụng Redis để lưu trữ và cập nhật số lượng bình luận cho mỗi video.
 * Khi một bình luận mới được tạo -> số lượng bình luận sẽ được tăng lên.
 * Khi một bình luận bị xóa -> số lượng bình luận sẽ được giảm xuống.
 */
@Service
@RequiredArgsConstructor
public class CommentCountService {
    private final StringRedisTemplate redisTemplate;
    private static final String KEY_PREFIX = "video:comment_count:";

    public void increment(String videoId) {
        String key = KEY_PREFIX + videoId;
        redisTemplate.opsForValue().increment(key);
    }

    public void decrement(String videoId) {
        String key = KEY_PREFIX + videoId;
        redisTemplate.opsForValue().decrement(key);
    }

    public long getCount(String videoId) {
        String key = KEY_PREFIX + videoId;
        String countStr = redisTemplate.opsForValue().get(key);
        return countStr != null ? Long.parseLong(countStr) : 0;
    }
}

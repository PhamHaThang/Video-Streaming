package com.streamingvideo.channel_service.service;

import com.streamingvideo.channel_service.repository.ChannelRepository;
import com.streamingvideo.channel_service.repository.SubscriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.UUID;

/**
 * SubcriberCountService sử dụng Redis để lưu trữ và cập nhật số lượng người đăng ký của mỗi kênh.
 * Khi có sự kiện đăng ký hoặc hủy đăng ký, dịch vụ này sẽ cập nhật số lượng người đăng ký tương ứng trong Redis.
 * Đảm bảo rằng số lượng người đăng ký được cập nhật nhanh chóng và có thể truy xuất một cách hiệu quả.
 */
@Service
@RequiredArgsConstructor
public class SubscriberCountService {
    private final StringRedisTemplate redisTemplate;
    private final ChannelRepository channelRepository;
    private final SubscriptionRepository subcriptionRepository;

    private static final String KEY_PREFIX = "channel:subscriber_count:";

    public void increment(UUID channelId) {
        redisTemplate.opsForValue().increment(KEY_PREFIX + channelId);
    }
    public void decrement(UUID channelId) {
        redisTemplate.opsForValue().decrement(KEY_PREFIX + channelId);
    }
    public long getCount(UUID channelId) {
        String countStr = redisTemplate.opsForValue().get(KEY_PREFIX + channelId);
        if (countStr == null) {
            // Nếu không có giá trị trong Redis, lấy số lượng người đăng ký từ cơ sở dữ liệu
            long count = subcriptionRepository.countByChannel_Id(channelId);
            redisTemplate.opsForValue().set(KEY_PREFIX + channelId, String.valueOf(count));
            return count;
        }
        return Long.parseLong(countStr);
    }
    /**
     * Sync Redis counters → PostgreSQL
     */
    @Transactional
    @Scheduled(fixedRate = 300_000) // 5 phút
    public void syncToDB() {
        Set<String> keys = redisTemplate.keys(KEY_PREFIX + "*");
        if (keys == null) return;

        for (String key : keys) {
            UUID channelId = UUID.fromString(key.replace(KEY_PREFIX, ""));
            long count = getCount(channelId);
            channelRepository.updateSubscriberCount(channelId, count);
        }
    }
}

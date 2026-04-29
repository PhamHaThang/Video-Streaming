package com.streamingvideo.channel_service.service.impl;

import com.streamingvideo.channel_service.dto.response.SubscriptionResponse;
import com.streamingvideo.channel_service.entity.Channel;
import com.streamingvideo.channel_service.entity.Subscription;
import com.streamingvideo.channel_service.event.ChannelEventPublisher;
import com.streamingvideo.channel_service.mapper.SubscriptionMapper;
import com.streamingvideo.channel_service.repository.ChannelRepository;
import com.streamingvideo.channel_service.repository.SubscriptionRepository;
import com.streamingvideo.channel_service.service.SubscriberCountService;
import com.streamingvideo.channel_service.service.SubscriptionService;
import com.streamingvideo.common_lib.dto.event.ChannelSubscribedEvent;
import com.streamingvideo.common_lib.dto.event.ChannelUnsubscribedEvent;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class SubscriptionServiceImpl implements SubscriptionService {
    private final SubscriptionRepository subscriptionRepository;
    private final ChannelRepository channelRepository;
    private final SubscriberCountService subscriberCountService;
    private final ChannelEventPublisher channelEventPublisher;

    @Override
    @Transactional
    public void subscribeToChannel(UUID userId, UUID channelId) {
        if (subscriptionRepository.existsByUserIdAndChannel_Id(userId, channelId)) {
            log.warn("User {} đã đăng ký kênh {} rồi", userId, channelId);
            throw new AppException(ErrorCode.ALREADY_SUBSCRIBED);
        }
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new AppException(ErrorCode.CHANNEL_NOT_FOUND,
                        "Channel với id " + channelId + " không tồn tại"));
        Subscription subscription = Subscription.builder()
                .userId(userId)
                .channel(channel)
                .bellEnabled(true)
                .build();
        subscriptionRepository.save(subscription);
        subscriberCountService.increment(channelId);
        channelEventPublisher.publishSubscribed(ChannelSubscribedEvent.builder()
                .channelId(channelId)
                .ownerId(channel.getUserId())
                .subscriberId(userId)
                .channelName(channel.getChannelName())
                .bellEnabled(true)
                .build());
        log.info("User {} đã đăng ký kênh {}", userId, channelId);
    }

    @Override
    @Transactional
    public void unsubscribeFromChannel(UUID userId, UUID channelId) {
        if (!subscriptionRepository.existsByUserIdAndChannel_Id(userId, channelId)) {
            log.warn("User {} chưa đăng ký kênh {} nên không thể hủy đăng ký", userId, channelId);
            throw new AppException(ErrorCode.NOT_SUBSCRIBED);
        }
        subscriptionRepository.deleteByUserIdAndChannel_Id(userId, channelId);
        subscriberCountService.decrement(channelId);
        channelEventPublisher.publishUnsubscribed(ChannelUnsubscribedEvent.builder()
                .channelId(channelId)
                .subscriberId(userId)
                .build());
        log.info("User {} đã hủy đăng ký kênh {}", userId, channelId);

    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<SubscriptionResponse> getUserSubscriptions(UUID userId, Pageable pageable) {
        Page<Subscription> page = subscriptionRepository.findByUserId(userId, pageable);
        return PageResponse.of(page, SubscriptionMapper::toSubscriptionResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isUserSubscribedToChannel(UUID userId, UUID channelId) {
        return subscriptionRepository.existsByUserIdAndChannel_Id(userId, channelId);
    }

    @Override
    @Transactional
    public void toggleSubscriptionBell(UUID userId, UUID channelId, boolean enable) {
        Subscription sub = subscriptionRepository.findByUserIdAndChannel_Id(userId, channelId)
                .orElseThrow(() -> new AppException(ErrorCode.NOT_SUBSCRIBED, "Bạn chưa đăng ký kênh này"));
        sub.setBellEnabled(enable);
        subscriptionRepository.save(sub);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UUID> getSubscribedChannelIds(UUID userId) {
        return subscriptionRepository.findSubscribedChannelIdsByUserId(userId);
    }
}

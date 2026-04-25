package com.streamingvideo.channel_service.repository;

import com.streamingvideo.channel_service.entity.Channel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface ChannelRepository extends JpaRepository<Channel, UUID> {
    Optional<Channel> findByHandle(String handle);
    Optional<Channel> findByUserId(UUID userId);
    boolean existsByHandle(String handle);

    @Modifying
    @Query("UPDATE Channel c SET c.subscriberCount = :count WHERE c.id = :channelId")
    void updateSubscriberCount(UUID channelId, long count);

        @Modifying
    @Query("UPDATE Channel c SET c.videoCount = c.videoCount + 1  WHERE c.id = :channelId")
    void incrementVideoCount(UUID channelId);
}

package com.streamingvideo.channel_service.repository;

import com.streamingvideo.channel_service.entity.Channel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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
    void updateSubscriberCount(@Param("channelId") UUID channelId, @Param("count") long count);

    @Modifying
    @Query("UPDATE Channel c SET c.videoCount = :count WHERE c.id = :channelId")
    void updateVideoCount(@Param("channelId") UUID channelId, @Param("count") int count);

    @Modifying
    @Query("UPDATE Channel c SET c.videoCount = COALESCE(c.videoCount, 0) + 1  WHERE c.id = :channelId")
    void incrementVideoCount(@Param("channelId") UUID channelId);

    @Modifying
    @Query("UPDATE Channel c SET c.videoCount = COALESCE(c.videoCount, 0) - 1 WHERE c.id = :channelId AND COALESCE(c.videoCount, 0) > 0")
    void decrementVideoCount(@Param("channelId") UUID channelId);

    @Modifying
    @Query("UPDATE Channel c SET c.totalViews = COALESCE(c.totalViews, 0L) + 1L WHERE c.id = :channelId")
    void incrementTotalViews(@Param("channelId") UUID channelId);
}

package com.streamingvideo.channel_service.repository;

import com.streamingvideo.channel_service.entity.Subscription;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription, UUID> {

    Optional<Subscription> findByUserIdAndChannel_Id(UUID userId, UUID channelId);

    boolean existsByUserIdAndChannel_Id(UUID userId, UUID channelId);

    Page<Subscription> findByUserId(UUID userId, Pageable pageable);

    @Modifying
    void deleteByUserIdAndChannel_Id(UUID userId, UUID channelId);

    long countByChannel_Id(UUID channelId);

    @Query("SELECT s.channel.id FROM Subscription s WHERE s.userId = :userId")
    List<UUID> findSubscribedChannelIdsByUserId(@Param("userId") UUID userId);

    @Modifying
    void deleteByUserId(UUID userId);

    @Modifying
    void deleteByChannel_Id(UUID channelId);
}

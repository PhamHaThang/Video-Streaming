package com.streamingvideo.channel_service.entity;

import com.streamingvideo.common_lib.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "channels")
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
public class Channel extends BaseEntity {
    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "channel_name", nullable = false, length = 100)
    private String channelName;

    @Column(nullable = false, unique = true, length = 50)
    private String handle; // unique identifier for the channel, used in URLs VD: Thang Dev -> handle: thangdev

    private String description;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(name = "banner_url", length = 500)
    private String bannerUrl;

    @Column(name = "subscriber_count", nullable = false)
    @Builder.Default
    private Long subscriberCount = 0L;

    @Column(name = "total_views", nullable = false)
    @Builder.Default
    private Long totalViews = 0L;

    @Column(name = "video_count", nullable = false)
    @Builder.Default
    private Integer videoCount = 0;

    @Column(name = "is_verified", nullable = false)
    @Builder.Default
    private Boolean isVerified = false;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "social_links", columnDefinition = "jsonb")
    private Map<String, String> socialLinks;
}

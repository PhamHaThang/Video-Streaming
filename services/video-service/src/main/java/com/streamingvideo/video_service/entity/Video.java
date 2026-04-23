package com.streamingvideo.video_service.entity;

import com.streamingvideo.common_lib.common.BaseEntity;
import com.streamingvideo.video_service.entity.enums.VideoStatus;
import com.streamingvideo.video_service.entity.enums.VideoVisibility;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "videos")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Video extends BaseEntity {
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "channel_id")
    private UUID channelId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, unique = true, length = 250)
    private String slug;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private VideoStatus status = VideoStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private VideoVisibility visibility = VideoVisibility.PUBLIC;

    private Integer duration;           // seconds
    private String resolution;          // "1080p"

    @Column(name = "file_size")
    private Long fileSize;              // bytes

    @Column(name = "raw_file_key", length = 500)
    private String rawFileKey;          // MinIO key

    @Column(name = "hls_key", length = 500)
    private String hlsKey;              // MinIO HLS folder key

    @Column(name = "thumbnail_key", length = 500)
    private String thumbnailKey;        // MinIO thumbnail key

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "video_tags",
            joinColumns = @JoinColumn(name = "video_id"),
            inverseJoinColumns = @JoinColumn(name = "tag_id"))
    private Set<Tag> tags = new HashSet<>();

    @Column(name = "view_count")
    @Builder.Default
    private Long viewCount = 0L;

    @Column(name = "like_count")
    @Builder.Default
    private Integer likeCount = 0;

    @Column(name = "dislike_count")
    @Builder.Default
    private Integer dislikeCount = 0;

    @Column(name = "comment_count")
    @Builder.Default
    private Integer commentCount = 0;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;
}

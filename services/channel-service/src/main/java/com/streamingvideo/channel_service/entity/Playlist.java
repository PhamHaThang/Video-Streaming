package com.streamingvideo.channel_service.entity;

import com.streamingvideo.channel_service.entity.enums.PlaylistVisibility;
import com.streamingvideo.common_lib.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "playlists")
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
public class Playlist extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "channel_id", nullable = false)
    private Channel channel;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 20)
    @Builder.Default
    @Enumerated(EnumType.STRING)
    private PlaylistVisibility visibility = PlaylistVisibility.PUBLIC;

    private String description;

    @Column(name = "video_count", nullable = false)
    @Builder.Default
    private Integer videoCount = 0;

    @Column(name = "thumbnail_url", length = 500)
    private String thumbnailUrl;
}

package com.streamingvideo.channel_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "playlist_videos")
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@IdClass(PlaylistVideo.PlaylistVideoId.class)
public class PlaylistVideo {
    @Id
    @Column(name = "playlist_id")
    private UUID playlistId;

    @Id
    @Column(name = "video_id")
    private UUID videoId;

    @Column(nullable = false)
    private Integer position;

    @Column(name = "added_at", nullable = false)
    @Builder.Default
    private Instant addedAt = Instant.now();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlaylistVideoId implements Serializable {
        private UUID playlistId;
        private UUID videoId;
    }
}

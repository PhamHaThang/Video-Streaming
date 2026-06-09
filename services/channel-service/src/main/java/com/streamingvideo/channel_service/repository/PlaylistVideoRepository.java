package com.streamingvideo.channel_service.repository;

import com.streamingvideo.channel_service.entity.PlaylistVideo;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PlaylistVideoRepository extends JpaRepository<PlaylistVideo, PlaylistVideo.PlaylistVideoId> {
    List<PlaylistVideo> findByPlaylistIdOrderByPositionAsc(UUID playlistId);

    Page<PlaylistVideo> findByPlaylistIdOrderByPositionAsc(UUID playlistId, Pageable pageable);

    @Modifying
    void deleteByPlaylistId(UUID playlistId);

    long countByPlaylistId(UUID playlistId);
}

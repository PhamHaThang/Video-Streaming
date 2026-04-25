package com.streamingvideo.channel_service.repository;

import com.streamingvideo.channel_service.entity.Playlist;
import com.streamingvideo.channel_service.entity.enums.PlaylistVisibility;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PlaylistRepository extends JpaRepository<Playlist, UUID> {
    List<Playlist> findByChannel_IdAndVisibility(UUID channelId, PlaylistVisibility visibility);

    List<Playlist> findByChannel_Id(UUID channelId);


}

package com.streamingvideo.channel_service.service;

import com.streamingvideo.channel_service.dto.request.CreatePlaylistRequest;
import com.streamingvideo.channel_service.dto.response.PlaylistResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

public interface PlaylistService {
    PlaylistResponse createPlaylist(UUID userId, UUID channelId, CreatePlaylistRequest request);

    PlaylistResponse getPlaylistById(UUID playlistId);

    List<PlaylistResponse> getPlaylistsByChannel(UUID channelId);

    PlaylistResponse updatePlaylist(UUID playlistId, UUID userId, CreatePlaylistRequest request);

    void deletePlaylist(UUID playlistId, UUID userId);

    void addVideoToPlaylist(UUID playlistId, UUID videoId, UUID userId);

    void removeVideoFromPlaylist(UUID playlistId, UUID videoId, UUID userId);

    PlaylistResponse uploadThumbnail(UUID playlistId, UUID userId, MultipartFile file);
}

package com.streamingvideo.channel_service.mapper;

import com.streamingvideo.channel_service.dto.response.PlaylistResponse;
import com.streamingvideo.channel_service.entity.Playlist;

public class PlaylistMapper {
    public static PlaylistResponse toPlaylistResponse(Playlist playlist) {
        if (playlist == null) return null;

        return PlaylistResponse.builder()
                .playlistId(playlist.getId())
                .channelId(playlist.getChannel().getId())
                .title(playlist.getTitle())
                .description(playlist.getDescription())
                .visibility(playlist.getVisibility().name())
                .videoCount(playlist.getVideoCount())
                .thumbnailUrl(playlist.getThumbnailUrl())
                .createdAt(playlist.getCreatedAt())
                .build();
    }
}

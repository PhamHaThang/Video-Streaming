package com.streamingvideo.channel_service.service.impl;

import com.streamingvideo.channel_service.dto.request.CreatePlaylistRequest;
import com.streamingvideo.channel_service.dto.response.PlaylistResponse;
import com.streamingvideo.channel_service.dto.response.PlaylistVideoResponse;
import com.streamingvideo.channel_service.entity.Channel;
import com.streamingvideo.channel_service.entity.Playlist;
import com.streamingvideo.channel_service.entity.PlaylistVideo;
import com.streamingvideo.channel_service.entity.enums.PlaylistVisibility;
import com.streamingvideo.channel_service.mapper.PlaylistMapper;
import com.streamingvideo.channel_service.repository.ChannelRepository;
import com.streamingvideo.channel_service.repository.PlaylistRepository;
import com.streamingvideo.channel_service.repository.PlaylistVideoRepository;
import com.streamingvideo.channel_service.service.MinioStorageService;
import com.streamingvideo.channel_service.service.PlaylistService;
import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PlaylistServiceImpl implements PlaylistService {
    private final PlaylistRepository playlistRepository;
    private final PlaylistVideoRepository playlistVideoRepository;
    private final ChannelRepository channelRepository;
    private final MinioStorageService minioStorageService;

    @Override
    @Transactional
    public PlaylistResponse createPlaylist(UUID userId, UUID channelId, CreatePlaylistRequest request) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new AppException(ErrorCode.CHANNEL_NOT_FOUND, "Channel không tồn tại"));
        if (!channel.getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED,
                    "Bạn không có quyền tạo playlist cho kênh này");
        }

        PlaylistVisibility visibility = PlaylistVisibility.PUBLIC;
        if (request.getVisibility() != null) {
            try {
                visibility = PlaylistVisibility.valueOf(request.getVisibility().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new AppException(ErrorCode.INVALID_REQUEST,
                        "Visibility không hợp lệ. Chấp nhận: PUBLIC, PRIVATE, UNLISTED");
            }
        }

        Playlist playlist = Playlist.builder()
                .channel(channel)
                .title(request.getTitle())
                .description(request.getDescription())
                .visibility(visibility)
                .build();
        playlist = playlistRepository.save(playlist);

        log.info("Created playlist '{}' in channel '{}'", playlist.getTitle(), channel.getHandle());
        return PlaylistMapper.toPlaylistResponse(playlist);
    }

    @Override
    @Transactional(readOnly = true)
    public PlaylistResponse getPlaylistById(UUID playlistId, UUID userId) {
        Playlist playlist = playlistRepository.findById(playlistId)
                .orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND, "Playlist không tồn tại"));
        ensurePlaylistVisible(playlist, userId);
        return PlaylistMapper.toPlaylistResponse(playlist);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<PlaylistVideoResponse> getPlaylistVideos(UUID playlistId, UUID userId, int page, int size,
            String sort) {
        Playlist playlist = playlistRepository.findById(playlistId)
                .orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND, "Playlist không tồn tại"));
        ensurePlaylistVisible(playlist, userId);

        Pageable pageable = PageRequest.of(page, size, buildSort(sort, "position", Sort.Direction.ASC));
        Page<PlaylistVideo> videoPage = playlistVideoRepository.findByPlaylistIdOrderByPositionAsc(playlistId,
                pageable);

        return PageResponse.of(videoPage, video -> PlaylistVideoResponse.builder()
                .videoId(video.getVideoId())
                .position(video.getPosition())
                .addedAt(video.getAddedAt())
                .build());
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<PlaylistResponse> getPlaylistsByChannel(UUID channelId, UUID userId, String visibility,
            int page, int size, String sort) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new AppException(ErrorCode.CHANNEL_NOT_FOUND, "Channel không tồn tại"));

        boolean isOwner = userId != null && channel.getUserId().equals(userId);
        Pageable pageable = PageRequest.of(page, size, buildSort(sort, "createdAt", Sort.Direction.DESC));
        Page<Playlist> playlistPage;

        if (visibility != null && !visibility.isBlank()) {
            PlaylistVisibility parsedVisibility;
            try {
                parsedVisibility = PlaylistVisibility.valueOf(visibility.toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new AppException(ErrorCode.INVALID_REQUEST,
                        "Visibility không hợp lệ. Chấp nhận: PUBLIC, PRIVATE, UNLISTED");
            }

            if (!isOwner && parsedVisibility != PlaylistVisibility.PUBLIC) {
                throw new AppException(ErrorCode.NOT_FOUND, "Playlist không tồn tại");
            }

            playlistPage = playlistRepository.findByChannel_IdAndVisibility(channelId, parsedVisibility, pageable);
        } else if (isOwner) {
            playlistPage = playlistRepository.findByChannel_Id(channelId, pageable);
        } else {
            playlistPage = playlistRepository.findByChannel_IdAndVisibility(
                    channelId, PlaylistVisibility.PUBLIC, pageable);
        }

        return PageResponse.of(playlistPage, PlaylistMapper::toPlaylistResponse);
    }

    private void ensurePlaylistVisible(Playlist playlist, UUID userId) {
        boolean isOwner = userId != null && playlist.getChannel().getUserId().equals(userId);
        boolean isPublic = playlist.getVisibility() == PlaylistVisibility.PUBLIC;
        if (!isOwner && !isPublic) {
            throw new AppException(ErrorCode.NOT_FOUND, "Playlist không tồn tại");
        }
    }

    @Override
    @Transactional
    public PlaylistResponse updatePlaylist(UUID playlistId, UUID userId, CreatePlaylistRequest request) {
        Playlist playlist = playlistRepository.findById(playlistId)
                .orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND, "Playlist không tồn tại"));
        if (!playlist.getChannel().getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED, "Bạn không có quyền cập nhật playlist này");
        }

        if (request.getTitle() != null)
            playlist.setTitle(request.getTitle());
        if (request.getDescription() != null)
            playlist.setDescription(request.getDescription());
        if (request.getVisibility() != null) {
            try {
                playlist.setVisibility(PlaylistVisibility.valueOf(request.getVisibility().toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new AppException(ErrorCode.INVALID_REQUEST, "Visibility không hợp lệ");
            }
        }

        playlist = playlistRepository.save(playlist);
        log.info("Updated playlist '{}'", playlist.getTitle());
        return PlaylistMapper.toPlaylistResponse(playlist);
    }

    @Override
    @Transactional
    public void deletePlaylist(UUID playlistId, UUID userId) {
        Playlist playlist = playlistRepository.findById(playlistId)
                .orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND, "Playlist không tồn tại"));
        if (!playlist.getChannel().getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED, "Bạn không có quyền xóa playlist này");
        }
        playlistVideoRepository.deleteByPlaylistId(playlistId);
        playlistRepository.delete(playlist);
        log.info("Deleted playlist '{}'", playlist.getTitle());
    }

    @Override
    @Transactional
    public void addVideoToPlaylist(UUID playlistId, UUID videoId, UUID userId) {
        Playlist playlist = playlistRepository.findById(playlistId)
                .orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND, "Playlist không tồn tại"));
        if (!playlist.getChannel().getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED,
                    "Bạn không có quyền thêm video vào playlist này");
        }
        long currentCount = playlistVideoRepository.countByPlaylistId(playlistId);
        PlaylistVideo pv = PlaylistVideo.builder()
                .playlistId(playlistId)
                .videoId(videoId)
                .position((int) currentCount + 1)
                .build();
        playlistVideoRepository.save(pv);

        playlist.setVideoCount(playlist.getVideoCount() + 1);
        playlistRepository.save(playlist);
        log.info("Added video {} to playlist '{}'", videoId, playlist.getTitle());
    }

    @Override
    @Transactional
    public void removeVideoFromPlaylist(UUID playlistId, UUID videoId, UUID userId) {
        Playlist playlist = playlistRepository.findById(playlistId)
                .orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND, "Playlist không tồn tại"));
        if (!playlist.getChannel().getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED,
                    "Bạn không có quyền xóa video khỏi playlist này");
        }
        PlaylistVideo.PlaylistVideoId pvId = new PlaylistVideo.PlaylistVideoId(playlistId, videoId);
        if (!playlistVideoRepository.existsById(pvId)) {
            throw new AppException(ErrorCode.NOT_FOUND, "Video không tồn tại trong playlist");
        }
        playlistVideoRepository.deleteById(pvId);

        playlist.setVideoCount(Math.max(0, playlist.getVideoCount() - 1));
        playlistRepository.save(playlist);
        log.info("Removed video {} from playlist '{}'", videoId, playlist.getTitle());
    }

    @Override
    @Transactional
    public PlaylistResponse uploadThumbnail(UUID playlistId, UUID userId, MultipartFile file) {
        Playlist playlist = playlistRepository.findById(playlistId)
                .orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND, "Playlist không tồn tại"));
        if (!playlist.getChannel().getUserId().equals(userId)) {
            throw new AppException(ErrorCode.CHANNEL_OWNERSHIP_REQUIRED, "Bạn không có quyền cập nhật playlist này");
        }
        String extension = getFileExtension(file.getOriginalFilename());
        String objectKey = "playlists/" + playlistId + "/thumbnail" + extension;
        String url = minioStorageService.uploadFile(objectKey, file);
        playlist.setThumbnailUrl(url);
        playlist = playlistRepository.save(playlist);
        log.info("Uploaded thumbnail for playlist '{}'", playlist.getTitle());
        return PlaylistMapper.toPlaylistResponse(playlist);
    }

    private String getFileExtension(String filename) {
        if (filename == null || !filename.contains("."))
            return ".jpg";
        return filename.substring(filename.lastIndexOf("."));
    }

    private Sort buildSort(String sort, String fallbackProperty, Sort.Direction fallbackDirection) {
        if (sort == null || sort.isBlank() || "newest".equalsIgnoreCase(sort)) {
            return Sort.by(Sort.Direction.DESC, fallbackProperty);
        }
        if ("oldest".equalsIgnoreCase(sort)) {
            return Sort.by(Sort.Direction.ASC, fallbackProperty);
        }
        return Sort.by(fallbackDirection, fallbackProperty);
    }
}

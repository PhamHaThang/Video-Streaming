package com.streamingvideo.video_service.service.impl;

import com.streamingvideo.common_lib.dto.response.PageResponse;
import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.video_service.client.ChannelClient;
import com.streamingvideo.video_service.config.VideoProperties;
import com.streamingvideo.video_service.dto.request.CreateVideoRequest;
import com.streamingvideo.video_service.dto.request.UpdateVideoRequest;
import com.streamingvideo.video_service.dto.response.VideoResponse;
import com.streamingvideo.video_service.dto.response.VideoStreamResponse;
import com.streamingvideo.video_service.entity.Category;
import com.streamingvideo.video_service.entity.Tag;
import com.streamingvideo.video_service.entity.Video;
import com.streamingvideo.video_service.entity.enums.VideoStatus;
import com.streamingvideo.video_service.entity.enums.VideoVisibility;
import com.streamingvideo.video_service.event.VideoEventPublisher;
import com.streamingvideo.video_service.mapper.VideoMapper;
import com.streamingvideo.video_service.repository.CategoryRepository;
import com.streamingvideo.video_service.repository.TagRepository;
import com.streamingvideo.video_service.repository.VideoRepository;
import com.streamingvideo.video_service.service.MinioStorageService;
import com.streamingvideo.video_service.service.VideoService;
import com.streamingvideo.video_service.utils.SlugGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class VideoServiceImpl implements VideoService {
    private final VideoRepository videoRepository;
    private final CategoryRepository categoryRepository;
    private final TagRepository tagRepository;
    private final MinioStorageService minioStorageService;
    private final VideoEventPublisher videoEventPublisher;
    private final VideoProperties videoProperties;
    private final ChannelClient channelClient;

    // ═══════════════════════════════════════
    // Upload
    // ═══════════════════════════════════════
    @Override
    @Transactional
    public VideoResponse uploadVideo(MultipartFile file, CreateVideoRequest request, UUID userId, UUID channelId) {
        // 1. Verify channel ownership
        if (channelId != null) {
            try {
                Boolean isOwner = channelClient.checkOwnership(channelId, userId).getBody();
                if (Boolean.FALSE.equals(isOwner)) {
                    throw new AppException(ErrorCode.FORBIDDEN, "Bạn không có quyền tải video lên channel này");
                }
            } catch (AppException e) {
                throw e;
            } catch (Exception e) {
                log.error("Failed to verify channel ownership for channelId={} userId={}", channelId, userId, e);
                throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION, "Lỗi kiểm tra quyền sở hữu kênh");
            }
        }

        // 2. Validate file
        validateVideoFile(file);

        // 3. Generate unique object key
        String objectKey = "videos/" + userId + "/" + UUID.randomUUID() + "/" + file.getOriginalFilename();

        // 3. Upload raw file to MinIO
        minioStorageService.uploadFile(
                videoProperties.getMinio().getRawBucket(),
                objectKey,
                file);

        // 4. Resolve category
        Category category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));
        }

        // 5. Resolve tags
        Set<Tag> tags = resolveTags(request.getTags());

        // 6. Resolve visibility
        VideoVisibility visibility = VideoVisibility.PUBLIC;
        if (request.getVisibility() != null) {
            try {
                visibility = VideoVisibility.valueOf(request.getVisibility().toUpperCase());
            } catch (IllegalArgumentException e) {
                log.warn("Invalid visibility '{}', defaulting to PUBLIC", request.getVisibility());
            }
        }

        // 7. Create video entity
        Video video = Video.builder()
                .userId(userId)
                .channelId(channelId)
                .title(request.getTitle())
                .description(request.getDescription())
                .slug(SlugGenerator.generate(request.getTitle()))
                .status(VideoStatus.PENDING)
                .visibility(visibility)
                .rawFileKey(objectKey)
                .fileSize(file.getSize())
                .category(category)
                .tags(tags)
                .build();

        video = videoRepository.save(video);

        // 8. Publish Kafka event for transcoding
        videoEventPublisher.publishVideoUploaded(video, objectKey, file.getContentType());

        log.info("Video uploaded successfully: id={}, title='{}'", video.getId(), video.getTitle());
        return VideoMapper.toVideoResponse(video);
    }

    // ═══════════════════════════════════════
    // Read
    // ═══════════════════════════════════════
    @Override
    @Transactional(readOnly = true)
    public VideoResponse getVideoById(UUID videoId) {
        Video video = findVideoOrThrow(videoId);
        VideoResponse response = VideoMapper.toVideoResponse(video);
        enrichWithUrls(response, video);
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<VideoResponse> getPublicVideos(int page, int size, String sort) {
        Pageable pageable = buildPageable(page, size, sort);
        Page<Video> videoPage = videoRepository.findByStatusAndVisibility(
                VideoStatus.READY, VideoVisibility.PUBLIC, pageable);
        return PageResponse.of(videoPage, video -> {
            VideoResponse r = VideoMapper.toVideoResponse(video);
            enrichWithUrls(r, video);
            return r;
        });
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<VideoResponse> getTrendingVideos(int page, int size, String sort) {
        Pageable pageable = PageRequest.of(page, size);
        LocalDateTime since = LocalDateTime.now().minusDays(7);
        List<Video> trending = videoRepository.findTrendingVideos(since, pageable);
        List<VideoResponse> responses = trending.stream().map(video -> {
            VideoResponse r = VideoMapper.toVideoResponse(video);
            enrichWithUrls(r, video);
            return r;
        }).toList();
        return PageResponse.<VideoResponse>builder()
                .data(responses)
                .page(page)
                .size(size)
                .totalElements(responses.size())
                .totalPages(1)
                .last(true)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<VideoResponse> getVideoByChannelId(UUID channelId) {
        Pageable pageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Video> videoPage = videoRepository.findByChannelIdAndStatusAndVisibility(
                channelId, VideoStatus.READY, VideoVisibility.PUBLIC, pageable);
        return PageResponse.of(videoPage, video -> {
            VideoResponse r = VideoMapper.toVideoResponse(video);
            enrichWithUrls(r, video);
            return r;
        });
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<VideoResponse> getVideoByCategory(String categorySlug) {
        Pageable pageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Video> videoPage = videoRepository.findByCategorySlug(categorySlug, pageable);
        return PageResponse.of(videoPage, video -> {
            VideoResponse r = VideoMapper.toVideoResponse(video);
            enrichWithUrls(r, video);
            return r;
        });
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<VideoResponse> getSubscriptionFeed(UUID userId, int page, int size) {
        // 1. Fetch subscribed channel IDs from channel-service
        List<UUID> channelIds = new ArrayList<>();
        try {
            var response = channelClient.getSubscribedChannelIds(userId);
            if (response.getBody() != null) {
                channelIds = response.getBody();
            }
        } catch (Exception e) {
            log.error("Failed to fetch subscribed channels for user {}", userId, e);
            return PageResponse.<VideoResponse>builder()
                    .data(Collections.emptyList())
                    .page(page)
                    .size(size)
                    .totalElements(0)
                    .totalPages(0)
                    .last(true)
                    .build();
        }

        if (channelIds.isEmpty()) {
            return PageResponse.<VideoResponse>builder()
                    .data(Collections.emptyList())
                    .page(page)
                    .size(size)
                    .totalElements(0)
                    .totalPages(0)
                    .last(true)
                    .build();
        }

        // 2. Fetch videos from those channels
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Video> videoPage = videoRepository.findByChannelIdInAndStatusAndVisibility(
                channelIds, VideoStatus.READY, VideoVisibility.PUBLIC, pageable);

        return PageResponse.of(videoPage, video -> {
            VideoResponse r = VideoMapper.toVideoResponse(video);
            enrichWithUrls(r, video);
            return r;
        });
    }

    // ═══════════════════════════════════════
    // Update
    // ═══════════════════════════════════════
    @Override
    @Transactional
    public VideoResponse updateVideo(UUID videoId, UpdateVideoRequest request, UUID userId) {
        Video video = findVideoOrThrow(videoId);
        verifyOwnership(video, userId);

        // Update fields
        if (request.getTitle() != null) {
            video.setTitle(request.getTitle());
            video.setSlug(SlugGenerator.generate(request.getTitle()));
        }
        if (request.getDescription() != null) {
            video.setDescription(request.getDescription());
        }
        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));
            video.setCategory(category);
        }
        if (request.getTags() != null) {
            video.setTags(resolveTags(request.getTags()));
        }
        if (request.getVisibility() != null) {
            try {
                video.setVisibility(VideoVisibility.valueOf(request.getVisibility().toUpperCase()));
            } catch (IllegalArgumentException e) {
                log.warn("Invalid visibility '{}', ignoring", request.getVisibility());
            }
        }

        video = videoRepository.save(video);
        videoEventPublisher.publishVideoMetadataUpdated(video);

        log.info("Video updated: id={}", videoId);
        return VideoMapper.toVideoResponse(video);
    }

    // ═══════════════════════════════════════
    // Delete
    // ═══════════════════════════════════════
    @Override
    @Transactional
    public void deleteVideo(UUID videoId, UUID userId) {
        Video video = findVideoOrThrow(videoId);
        verifyOwnership(video, userId);

        // Soft delete: set status to DELETED
        video.setStatus(VideoStatus.DELETED);
        videoRepository.save(video);

        // Publish event for cleanup (MinIO files, search index, etc.)
        videoEventPublisher.publishVideoDeleted(video);

        log.info("Video soft-deleted: id={}", videoId);
    }

    // ═══════════════════════════════════════
    // Stream
    // ═══════════════════════════════════════
    @Override
    @Transactional(readOnly = true)
    public VideoStreamResponse getStreamUrl(UUID videoId) {
        Video video = findVideoOrThrow(videoId);

        if (video.getStatus() != VideoStatus.READY) {
            throw new AppException(ErrorCode.VIDEO_NOT_READY);
        }

        String hlsUrl = null;
        if (video.getHlsKey() != null) {
            hlsUrl = minioStorageService.getPresignedUrl(
                    videoProperties.getMinio().getHlsBucket(),
                    video.getHlsKey(),
                    Duration.ofHours(2));
        }

        String thumbnailUrl = null;
        if (video.getThumbnailKey() != null) {
            thumbnailUrl = minioStorageService.getPresignedUrl(
                    videoProperties.getMinio().getThumbnailBucket(),
                    video.getThumbnailKey(),
                    Duration.ofHours(2));
        }

        return VideoStreamResponse.builder()
                .videoId(video.getId())
                .title(video.getTitle())
                .hlsUrl(hlsUrl)
                .thumbnailUrl(thumbnailUrl)
                .duration(video.getDuration())
                .resolution(video.getResolution())
                .build();
    }

    // ═══════════════════════════════════════
    // Helpers
    // ═══════════════════════════════════════
    private Video findVideoOrThrow(UUID videoId) {
        return videoRepository.findById(videoId)
                .orElseThrow(() -> new AppException(ErrorCode.VIDEO_NOT_FOUND));
    }

    private void verifyOwnership(Video video, UUID userId) {
        if (!video.getUserId().equals(userId)) {
            throw new AppException(ErrorCode.VIDEO_OWNERSHIP_REQUIRED);
        }
    }

    private void validateVideoFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_REQUEST);
        }

        // Check file type
        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("video/")) {
            throw new AppException(ErrorCode.INVALID_FILE_TYPE);
        }

        // Check file size
        long maxBytes = (long) videoProperties.getVideo().getMaxUploadSizeGb() * 1024 * 1024 * 1024;
        if (file.getSize() > maxBytes) {
            throw new AppException(ErrorCode.FILE_TOO_LARGE);
        }
    }

    private Set<Tag> resolveTags(List<String> tagNames) {
        if (tagNames == null || tagNames.isEmpty())
            return new HashSet<>();

        Set<Tag> tags = new HashSet<>();
        for (String name : tagNames) {
            String trimmed = name.trim();
            if (trimmed.isEmpty())
                continue;

            Tag tag = tagRepository.findByNameIgnoreCase(trimmed)
                    .orElseGet(() -> tagRepository.save(
                            Tag.builder()
                                    .name(trimmed)
                                    .slug(SlugGenerator.generate(trimmed))
                                    .build()));
            tags.add(tag);
        }
        return tags;
    }

    private Pageable buildPageable(int page, int size, String sort) {
        Sort sortOrder = Sort.by(Sort.Direction.DESC, "createdAt");
        if ("views".equalsIgnoreCase(sort)) {
            sortOrder = Sort.by(Sort.Direction.DESC, "viewCount");
        } else if ("oldest".equalsIgnoreCase(sort)) {
            sortOrder = Sort.by(Sort.Direction.ASC, "createdAt");
        }
        return PageRequest.of(page, size, sortOrder);
    }

    private void enrichWithUrls(VideoResponse response, Video video) {
        if (video.getThumbnailKey() != null) {
            response.setThumbnailUrl(
                    minioStorageService.getPresignedUrl(
                            videoProperties.getMinio().getThumbnailBucket(),
                            video.getThumbnailKey(),
                            Duration.ofHours(2)));
        }
        if (video.getHlsKey() != null) {
            response.setHlsUrl(
                    minioStorageService.getPresignedUrl(
                            videoProperties.getMinio().getHlsBucket(),
                            video.getHlsKey(),
                            Duration.ofHours(2)));
        }
    }
}

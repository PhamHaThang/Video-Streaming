package com.streamingvideo.video_service.mapper;

import com.streamingvideo.video_service.dto.response.VideoResponse;
import com.streamingvideo.video_service.entity.Tag;
import com.streamingvideo.video_service.entity.Video;

import java.util.List;
import java.util.Set;

public class VideoMapper {

    public static VideoResponse toVideoResponse(Video video) {
        VideoResponse.VideoStats stats = mapStats(video);

        return VideoResponse.builder()
                .videoId(video.getId())
                .userId(video.getUserId())
                .title(video.getTitle())
                .description(video.getDescription())
                .slug(video.getSlug())
                .status(video.getStatus().name())
                .visibility(video.getVisibility().name())
                .duration(video.getDuration())
                .resolution(video.getResolution())
                .fileSize(video.getFileSize())
                .category(video.getCategory() != null
                        ? CategoryMapper.toCategoryResponse(video.getCategory())
                        : null)
                .tags(mapTags(video.getTags()))
                .statistics(stats)
                .publishedAt(video.getPublishedAt())
                .createdAt(video.getCreatedAt())
                // ── Flat convenience fields for frontend ──
                .channelId(video.getChannelId())
                .viewCount(video.getViewCount())
                .likeCount(video.getLikeCount())
                .dislikeCount(video.getDislikeCount())
                .commentCount(video.getCommentCount())
                .build();
    }

    private static List<String> mapTags(Set<Tag> tags) {
        if (tags == null)
            return List.of();
        return tags.stream().map(Tag::getName).toList();
    }

    private static VideoResponse.VideoStats mapStats(Video video) {
        return VideoResponse.VideoStats.builder()
                .viewCount(video.getViewCount())
                .likeCount(video.getLikeCount())
                .dislikeCount(video.getDislikeCount())
                .commentCount(video.getCommentCount())
                .build();
    }
}

package com.streamingvideo.video_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoResponse {
    private UUID videoId;
    private String title;
    private String slug;
    private String status;
    private String visibility;
    private Integer duration;
    private String resolution;
    private Long fileSize;
    private String thumbnailUrl;
    private String hlsUrl;
    private CategoryResponse category;
    private List<String> tags;
    private ChannelSnapshot channel;
    private VideoStats statistics;
    private LocalDateTime publishedAt;
    private LocalDateTime createdAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChannelSnapshot {
        private UUID channelId;
        private String channelName;
        private String avatarUrl;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class VideoStats {
        private long viewCount;
        private int likeCount;
        private int dislikeCount;
        private int commentCount;
    }
}

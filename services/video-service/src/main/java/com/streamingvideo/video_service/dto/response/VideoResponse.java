package com.streamingvideo.video_service.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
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
@JsonInclude(JsonInclude.Include.NON_NULL)
public class VideoResponse {
    private UUID videoId;
    private UUID userId;
    private String title;
    private String description;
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

    private UUID channelId;
    private String channelName;
    private String channelAvatarUrl;
    private Long viewCount;
    private Integer likeCount;
    private Integer dislikeCount;
    private Integer commentCount;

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

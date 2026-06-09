package com.streamingvideo.search_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SuggestResponse {
    private List<SuggestItem> videos;
    private List<SuggestItem> channels;
    private List<String> keywords;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @Builder
    public static class SuggestItem {
        private String id;
        private String title;
        private String subtitle;
        private String thumbnailUrl;
        private String type; // "video" or "channel"
        private String slug;
    }
}

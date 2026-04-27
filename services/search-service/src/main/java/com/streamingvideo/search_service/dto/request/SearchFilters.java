package com.streamingvideo.search_service.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SearchFilters {
    private String q;
    private String type = "all";       // all, video, channel
    private String category;
    private String duration;           // short, medium, long
    private String uploadDate;         // today, week, month, year
    private String sort = "relevance"; // relevance, viewCount, date, rating
    private int page = 0;
    private int size = 20;
}

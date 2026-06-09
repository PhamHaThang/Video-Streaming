package com.streamingvideo.search_service.dto.response;

import com.streamingvideo.search_service.document.ChannelDocument;
import com.streamingvideo.search_service.document.VideoDocument;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SearchResultResponse {
    private List<VideoDocument> videos;
    private List<ChannelDocument> channels;
    private long totalResults;
    private int totalPages;
    private int page;
    private int size;
    private long tookMs;
}

package com.streamingvideo.search_service.service;

import com.streamingvideo.search_service.document.ChannelDocument;
import com.streamingvideo.search_service.document.VideoDocument;
import com.streamingvideo.search_service.dto.request.SearchFilters;
import com.streamingvideo.search_service.dto.response.SearchResultResponse;
import com.streamingvideo.search_service.dto.response.SuggestResponse;
import org.springframework.data.elasticsearch.core.SearchHits;

import java.util.List;

public interface SearchService {
    SearchResultResponse search(SearchFilters filters);

    SearchHits<ChannelDocument> searchChannels(SearchFilters filters);

    SearchHits<VideoDocument> searchVideos(SearchFilters filters);

    List<String> suggest(String prefix);

    SuggestResponse suggestRich(String prefix, int limit);


}

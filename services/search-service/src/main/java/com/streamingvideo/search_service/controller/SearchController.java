package com.streamingvideo.search_service.controller;

import com.streamingvideo.common_lib.dto.response.ApiResponse;
import com.streamingvideo.search_service.dto.request.SearchFilters;
import com.streamingvideo.search_service.dto.response.SearchResultResponse;
import com.streamingvideo.search_service.dto.response.SuggestResponse;
import com.streamingvideo.search_service.service.SearchService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/search")
@RequiredArgsConstructor
public class SearchController {
    private final SearchService searchService;

    @GetMapping
    public ResponseEntity<ApiResponse<SearchResultResponse>> search(SearchFilters filters) {
        SearchResultResponse result = searchService.search(filters);
        return ResponseEntity.ok(ApiResponse.success("Tìm kiếm thành công",result));
    }

    @GetMapping("/videos")
    public ResponseEntity<ApiResponse<SearchResultResponse>> searchVideos(SearchFilters filters) {
        filters.setType("video");
        return ResponseEntity.ok(ApiResponse.success("Tìm kiếm video thành công", searchService.search(filters)));
    }

    @GetMapping("/channels")
    public ResponseEntity<ApiResponse<SearchResultResponse>> searchChannels(SearchFilters filters) {
        filters.setType("channel");
        return ResponseEntity.ok(ApiResponse.success("Tìm kiếm channel thành công",searchService.search(filters)));
    }

    @GetMapping("/suggest")
    public ResponseEntity<ApiResponse<List<String>>> suggest(@RequestParam String q) {
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách từ khóa gợi ý thành công", searchService.suggest(q)));
    }

    @GetMapping("/suggest/rich")
    public ResponseEntity<ApiResponse<SuggestResponse>> suggestRich(
            @RequestParam String q,
            @RequestParam(defaultValue = "5") int limit) {
        return ResponseEntity.ok(ApiResponse.success("Lấy gợi ý thành công", searchService.suggestRich(q, limit)));
    }
}

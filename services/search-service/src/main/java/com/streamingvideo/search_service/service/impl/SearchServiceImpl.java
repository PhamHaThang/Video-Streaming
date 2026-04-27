package com.streamingvideo.search_service.service.impl;

import co.elastic.clients.elasticsearch._types.query_dsl.BoolQuery;
import co.elastic.clients.elasticsearch._types.query_dsl.TextQueryType;
import co.elastic.clients.json.JsonData;
import com.streamingvideo.search_service.document.ChannelDocument;
import com.streamingvideo.search_service.document.VideoDocument;
import com.streamingvideo.search_service.dto.request.SearchFilters;
import com.streamingvideo.search_service.dto.response.SearchResultResponse;
import com.streamingvideo.search_service.service.SearchService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.elasticsearch.client.elc.NativeQuery;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.data.elasticsearch.core.query.FetchSourceFilter;
import org.springframework.data.elasticsearch.core.query.Order;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class SearchServiceImpl implements SearchService {
    private final ElasticsearchOperations elasticsearchOperations;

    @Override
    public SearchResultResponse search(SearchFilters filters) {
        long start = System.currentTimeMillis();
        List<VideoDocument> videos = new ArrayList<>();
        List<ChannelDocument> channels = new ArrayList<>();
        long total = 0;

        if (!"channel".equals(filters.getType())) {
            SearchHits<VideoDocument> videoHits = searchVideos(filters);
            videos = videoHits.stream().map(h -> h.getContent()).toList();
            total += videoHits.getTotalHits();
        }
        if (!"video".equals(filters.getType())) {
            SearchHits<ChannelDocument> channelHits = searchChannels(filters);
            channels = channelHits.stream().map(h -> h.getContent()).toList();
            total += channelHits.getTotalHits();
        }
        return SearchResultResponse.builder()
                .videos(videos).channels(channels)
                .totalResults(total)
                .page(filters.getPage()).size(filters.getSize())
                .tookMs(System.currentTimeMillis() - start)
                .build();
    }

    @Override
    public SearchHits<VideoDocument> searchVideos(SearchFilters filters) {
        NativeQuery query = NativeQuery.builder()
                .withQuery(q -> q.bool(b -> {
                    b.must(m -> m.multiMatch(mm -> mm
                            .query(filters.getQ())
                            .fields("title^3", "tags^2", "channelName^1.5", "description")
                            .type(TextQueryType.BestFields)
                            .fuzziness("AUTO")));

                    if (filters.getCategory() != null)
                        b.filter(fl -> fl.term(t -> t
                                .field("category").value(filters.getCategory())));
                    if (filters.getDuration() != null)
                        applyDurationFilter(b, filters.getDuration());
                    if (filters.getUploadDate() != null)
                        applyDateFilter(b, filters.getUploadDate());
                    return b;
                }))
                .withSort(buildSort(filters.getSort()))
                .withPageable(PageRequest.of(filters.getPage(), filters.getSize()))
                .build();

        return elasticsearchOperations.search(query, VideoDocument.class);
    }

    @Override
    public SearchHits<ChannelDocument> searchChannels(SearchFilters filters) {
        NativeQuery query = NativeQuery.builder()
                .withQuery(q -> q.multiMatch(mm -> mm
                        .query(filters.getQ())
                        .fields("channelName^3", "handle^2", "description")
                        .type(TextQueryType.BestFields)
                        .fuzziness("AUTO")))
                .withPageable(PageRequest.of(0, 5))
                .build();

        return elasticsearchOperations.search(query, ChannelDocument.class);
    }

    @Override
    public List<String> suggest(String prefix) {
        NativeQuery query = NativeQuery.builder()
                .withQuery(q -> q.match(m -> m
                        .field("title.suggest").query(prefix)))
                .withPageable(PageRequest.of(0, 10))
                .withSourceFilter(new FetchSourceFilter(
                        true, new String[] { "title" }, new String[0]))
                .build();

        return elasticsearchOperations.search(query, VideoDocument.class).stream()
                .map(h -> h.getContent().getTitle())
                .distinct().limit(10).toList();
    }

    // ---- Helper ---- //
    private void applyDurationFilter(BoolQuery.Builder b, String duration) {
        switch (duration) {
            case "short" -> b.filter(f -> f.range(r -> r.number(n -> n
                    .field("duration")
                    .gte(0.0)
                    .lte(240.0)))); // 4 minutes
            case "medium" -> b.filter(f -> f.range(r -> r.number(n -> n
                    .field("duration")
                    .gte(240.0)
                    .lte(1200.0))));
            case "long" -> b.filter(f -> f.range(r -> r.number(n -> n
                    .field("duration")
                    .gte(1200.0))));
        }
    }

    private void applyDateFilter(BoolQuery.Builder b, String uploadDate) {
        Instant from = switch (uploadDate) {
            case "today" -> Instant.now().minus(1, ChronoUnit.DAYS);
            case "week" -> Instant.now().minus(7, ChronoUnit.DAYS);
            case "month" -> Instant.now().minus(30, ChronoUnit.DAYS);
            case "year" -> Instant.now().minus(365, ChronoUnit.DAYS);
            default -> null;
        };
        if (from != null) {
            b.filter(f -> f.range(r -> r.date(d -> d
                    .field("publishedAt")
                    .gte(from.toString()))));
        }
    }

    private Sort buildSort(String sort) {
        if (sort == null)
            return Sort.by(Sort.Direction.DESC, "_score");
        return switch (sort) {
            case "viewCount" -> Sort.by(Sort.Direction.DESC, "viewCount");
            case "date" -> Sort.by(Sort.Direction.DESC, "publishedAt");
            case "rating" -> Sort.by(Sort.Direction.DESC, "likeCount");
            default -> Sort.by(Sort.Direction.DESC, "_score");
        };
    }
}

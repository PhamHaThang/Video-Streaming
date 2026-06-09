package com.streamingvideo.search_service.service.impl;

import co.elastic.clients.elasticsearch._types.query_dsl.BoolQuery;
import co.elastic.clients.elasticsearch._types.query_dsl.TextQueryType;
import com.streamingvideo.search_service.document.ChannelDocument;
import com.streamingvideo.search_service.document.VideoDocument;
import com.streamingvideo.search_service.dto.request.SearchFilters;
import com.streamingvideo.search_service.dto.response.SearchResultResponse;
import com.streamingvideo.search_service.dto.response.SuggestResponse;
import com.streamingvideo.search_service.service.SearchService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.elasticsearch.client.elc.NativeQuery;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.data.elasticsearch.core.query.FetchSourceFilter;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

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

        if (filters.getQ() == null || filters.getQ().trim().isEmpty()) {
            return SearchResultResponse.builder()
                    .videos(videos).channels(channels)
                    .totalResults(total)
                    .totalPages(0)
                    .page(filters.getPage()).size(filters.getSize())
                    .tookMs(System.currentTimeMillis() - start)
                    .build();
        }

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
                .totalPages(filters.getSize() > 0 ? (int) Math.ceil((double) total / filters.getSize()) : 1)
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
        if (prefix == null || prefix.trim().isEmpty()) {
            return List.of();
        }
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

    @Override
    public SuggestResponse suggestRich(String prefix, int limit) {
        if (prefix == null || prefix.trim().isEmpty()) {
            return SuggestResponse.builder()
                    .videos(List.of()).channels(List.of()).keywords(List.of())
                    .build();
        }

        int videoLimit = Math.min(limit, 5);
        int channelLimit = Math.min(limit, 3);

        // Search videos by title.suggest + tags
        NativeQuery videoQuery = NativeQuery.builder()
                .withQuery(q -> q.bool(b -> b
                        .should(s -> s.match(m -> m.field("title.suggest").query(prefix).boost(3.0f)))
                        .should(s -> s.match(m -> m.field("tags").query(prefix).boost(1.0f)))
                        .should(s -> s.match(m -> m.field("channelName").query(prefix).boost(1.5f)))
                        .minimumShouldMatch("1")))
                .withPageable(PageRequest.of(0, videoLimit))
                .withSourceFilter(new FetchSourceFilter(
                        true, new String[] { "title", "channelName", "thumbnailUrl", "slug", "duration", "viewCount" }, new String[0]))
                .build();

        List<SuggestResponse.SuggestItem> videoItems = elasticsearchOperations
                .search(videoQuery, VideoDocument.class).stream()
                .map(h -> {
                    VideoDocument doc = h.getContent();
                    String subtitle = doc.getChannelName() != null ? doc.getChannelName() : "";
                    if (doc.getViewCount() != null && doc.getViewCount() > 0) {
                        subtitle += " · " + formatViews(doc.getViewCount()) + " lượt xem";
                    }
                    return SuggestResponse.SuggestItem.builder()
                            .id(doc.getVideoId())
                            .title(doc.getTitle())
                            .subtitle(subtitle)
                            .thumbnailUrl(doc.getThumbnailUrl())
                            .type("video")
                            .slug(doc.getSlug())
                            .build();
                })
                .toList();

        // Search channels
        NativeQuery channelQuery = NativeQuery.builder()
                .withQuery(q -> q.match(m -> m.field("channelName").query(prefix)))
                .withPageable(PageRequest.of(0, channelLimit))
                .withSourceFilter(new FetchSourceFilter(
                        true, new String[] { "channelId", "channelName", "avatarUrl", "subscriberCount" }, new String[0]))
                .build();

        List<SuggestResponse.SuggestItem> channelItems = new ArrayList<>();
        try {
            channelItems = elasticsearchOperations
                    .search(channelQuery, ChannelDocument.class).stream()
                    .map(h -> {
                        ChannelDocument doc = h.getContent();
                        return SuggestResponse.SuggestItem.builder()
                                .id(doc.getChannelId())
                                .title(doc.getChannelName())
                                .subtitle("Kênh")
                                .thumbnailUrl(doc.getAvatarUrl())
                                .type("channel")
                                .build();
                    })
                    .toList();
        } catch (Exception e) {
            log.warn("Channel suggest failed: {}", e.getMessage());
        }

        // Extract smart keyword suggestions from video titles + tags
        Set<String> keywordSet = new LinkedHashSet<>();
        String prefixLower = prefix.trim().toLowerCase();

        // 1. Add matching tags first (these are short & relevant)
        videoItems.stream()
                .filter(v -> v.getTitle() != null)
                .forEach(v -> {
                    // We don't have tags in SuggestItem, so extract from original query results
                });

        // Fetch tags from the ES video documents directly
        try {
            NativeQuery tagQuery = NativeQuery.builder()
                    .withQuery(q -> q.bool(b -> b
                            .should(s -> s.match(m -> m.field("title.suggest").query(prefix).boost(3.0f)))
                            .should(s -> s.match(m -> m.field("tags").query(prefix).boost(2.0f)))
                            .minimumShouldMatch("1")))
                    .withPageable(PageRequest.of(0, 10))
                    .withSourceFilter(new FetchSourceFilter(
                            true, new String[] { "title", "tags" }, new String[0]))
                    .build();

            elasticsearchOperations.search(tagQuery, VideoDocument.class).stream()
                    .forEach(h -> {
                        VideoDocument doc = h.getContent();
                        // Add matching tags
                        if (doc.getTags() != null) {
                            doc.getTags().stream()
                                    .filter(tag -> tag.toLowerCase().contains(prefixLower))
                                    .forEach(keywordSet::add);
                        }
                        // Extract short phrases from title (split by common delimiters)
                        if (doc.getTitle() != null) {
                            String title = doc.getTitle();
                            // Split by : | - ? ! and take phrases that contain the prefix
                            String[] parts = title.split("[:\\|\\-?!]+");
                            for (String part : parts) {
                                String trimmed = part.trim();
                                if (!trimmed.isEmpty() && trimmed.toLowerCase().contains(prefixLower)
                                        && trimmed.length() <= 50) {
                                    keywordSet.add(trimmed);
                                }
                            }
                            // Also add the full title if short enough
                            if (title.length() <= 60) {
                                keywordSet.add(title);
                            }
                        }
                    });
        } catch (Exception e) {
            log.warn("Keyword extraction failed: {}", e.getMessage());
        }

        // If no keywords found, fall back to video titles
        if (keywordSet.isEmpty()) {
            videoItems.stream()
                    .map(SuggestResponse.SuggestItem::getTitle)
                    .filter(t -> t != null)
                    .forEach(keywordSet::add);
        }

        List<String> keywords = keywordSet.stream().limit(5).toList();

        return SuggestResponse.builder()
                .videos(videoItems)
                .channels(channelItems)
                .keywords(keywords)
                .build();
    }

    private String formatViews(Long count) {
        if (count == null || count == 0) return "0";
        if (count >= 1_000_000) return String.format("%.1fM", count / 1_000_000.0);
        if (count >= 1_000) return String.format("%.1fK", count / 1_000.0);
        return count.toString();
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

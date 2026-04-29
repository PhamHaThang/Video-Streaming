package com.streamingvideo.analytics_service.service.impl;

import com.streamingvideo.analytics_service.repository.ClickHouseRepository;
import com.streamingvideo.analytics_service.service.TrendingService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TrendingServiceImpl implements TrendingService {

    private final ClickHouseRepository repo;

    @Override
    public List<String> getTrendingVideoIds(int limit) {
        return repo.getTrendingVideoIds(limit);
    }
}

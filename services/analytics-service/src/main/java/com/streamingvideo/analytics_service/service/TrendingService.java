package com.streamingvideo.analytics_service.service;

import java.util.List;

public interface TrendingService {
    List<String> getTrendingVideoIds(int limit);
}

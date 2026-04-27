package com.streamingvideo.search_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.elasticsearch.repository.config.EnableElasticsearchRepositories;

@Configuration
@EnableElasticsearchRepositories(basePackages = "com.streamingvideo.search_service")
public class ElasticsearchConfig {
}

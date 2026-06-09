package com.streamingvideo.search_service.config;

import com.streamingvideo.search_service.document.ChannelDocument;
import com.streamingvideo.search_service.document.VideoDocument;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.IndexOperations;

/**
 * Auto-creates Elasticsearch indices on startup if they don't exist.
 * This prevents NoSuchIndexException when searching before any data is indexed.
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class IndexInitializer implements CommandLineRunner {

    private final ElasticsearchOperations elasticsearchOperations;

    @Override
    public void run(String... args) {
        createIndexIfNotExists(VideoDocument.class, "videos");
        createIndexIfNotExists(ChannelDocument.class, "channels");
    }

    private void createIndexIfNotExists(Class<?> documentClass, String indexName) {
        try {
            IndexOperations indexOps = elasticsearchOperations.indexOps(documentClass);
            if (!indexOps.exists()) {
                indexOps.createWithMapping();
                log.info("Created Elasticsearch index: {}", indexName);
            } else {
                log.info("Elasticsearch index already exists: {}", indexName);
            }
        } catch (Exception e) {
            log.error("Failed to create Elasticsearch index {}: {}", indexName, e.getMessage());
        }
    }
}

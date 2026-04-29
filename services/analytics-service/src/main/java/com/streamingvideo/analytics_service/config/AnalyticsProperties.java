package com.streamingvideo.analytics_service.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Typed config binding for app.analytics.* properties.
 */
@Data
@Configuration
@ConfigurationProperties(prefix = "app.analytics")
public class AnalyticsProperties {
    private int batchSize = 1000;
    private int flushIntervalSeconds = 10;
}

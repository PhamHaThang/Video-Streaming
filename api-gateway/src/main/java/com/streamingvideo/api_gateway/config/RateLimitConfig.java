package com.streamingvideo.api_gateway.config;

import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import reactor.core.publisher.Mono;

/**
 * Cau hinh Key Resolver cho Rate Limiting (Spring Cloud Gateway
 * RequestRateLimiter).
 *
 * <p>
 * application.yml su dung: key-resolver: "#{@ipKeyResolver}"
 * nen phai co bean ipKeyResolver.
 *
 * @author Streaming Video Team
 * @since 1.0.0
 */
@Configuration
public class RateLimitConfig {

    /**
     * Rate limit key dua tren IP address cua client.
     * Day la primary resolver, duoc su dung boi default-filters trong
     * application.yml.
     */
    @Bean
    @Primary
    public KeyResolver ipKeyResolver() {
        return exchange -> {
            String ip = exchange.getRequest().getRemoteAddress() != null
                    ? exchange.getRequest().getRemoteAddress().getAddress().getHostAddress()
                    : "unknown";
            return Mono.just(ip);
        };
    }

    /**
     * Rate limit key dua tren User ID (cho authenticated requests).
     * Co the su dung cho specific routes neu can.
     */
    @Bean
    public KeyResolver userKeyResolver() {
        return exchange -> {
            String userId = exchange.getRequest().getHeaders().getFirst("X-User-Id");
            if (userId != null && !userId.isEmpty()) {
                return Mono.just(userId);
            }
            // Fallback to IP
            String ip = exchange.getRequest().getRemoteAddress() != null
                    ? exchange.getRequest().getRemoteAddress().getAddress().getHostAddress()
                    : "unknown";
            return Mono.just(ip);
        };
    }
}

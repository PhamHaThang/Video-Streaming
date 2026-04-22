package com.streamingvideo.api_gateway.filter;

import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * Log request/response cho moi API call qua Gateway.
 * Order 0 -> chay sau JWT filter (-100) va RateLimiting.
 *
 */
@Slf4j
@Component
public class LoggingFilter implements GlobalFilter, Ordered {

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String requestId = request.getHeaders().getFirst("X-Request-Id");
        String userId = request.getHeaders().getFirst("X-User-Id");

        long startTime = System.currentTimeMillis();
        log.info(">>> {} {} | requestId={} userId={} ip={}",
                request.getMethod(), request.getPath(),
                requestId, userId,
                request.getRemoteAddress());

        return chain.filter(exchange).then(Mono.fromRunnable(() -> {
            long elapsed = System.currentTimeMillis() - startTime;
            log.info("<<< {} {} | status={} time={}ms requestId={}",
                    request.getMethod(), request.getPath(),
                    exchange.getResponse().getStatusCode(), elapsed, requestId);
        }));
    }

    @Override
    public int getOrder() {
        return 0;
    }
}

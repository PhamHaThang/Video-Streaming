package com.streamingvideo.api_gateway.filter;

import com.streamingvideo.api_gateway.utils.JwtUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.List;

/**
 * Global JWT Authentication Filter cho API Gateway.
 *
 * <p>
 * Xac thuc JWT token tren moi request (tru public endpoints).
 * Neu token hop le, forward user info (userId, roles, email)
 * toi downstream services qua custom headers.
 *
 * <p>
 * Thu tu thuc thi: sau RequestId filter (-200), truoc Logging filter (0).
 */
@Slf4j
@Component
public class JwtAuthenticationFilter implements GlobalFilter, Ordered {

    private final JwtUtil jwtUtil;
    private final AntPathMatcher pathMatcher = new AntPathMatcher();

    /**
     * Endpoints KHONG can JWT authentication.
     * Tat ca endpoints khac deu yeu cau valid Bearer token.
     */
    private static final List<String> PUBLIC_ENDPOINTS = List.of(
            "/api/v1/auth/**",
            "/api/v1/search/**",
            "/api/v1/suggest/**",
            "/api/v1/stream/**",
            "/ws/**",
            "/actuator/**",
            "/fallback/**");

    /**
     * POST endpoints that are fully public (no JWT required).
     */
    private static final List<String> PUBLIC_POST_ENDPOINTS = List.of(
            "/api/v1/videos/batch",
            "/api/v1/reactions/videos/*/view");

    /**
     * Endpoints chi public voi GET method.
     * POST/PUT/DELETE van yeu cau JWT.
     */
    private static final List<String> PUBLIC_GET_ENDPOINTS = List.of(
            "/api/v1/videos",
            "/api/v1/videos/**",
            "/api/v1/categories",
            "/api/v1/categories/**",
            "/api/v1/tags",
            "/api/v1/tags/**",
            "/api/v1/channels",
            "/api/v1/channels/**",
            "/api/v1/playlists",
            "/api/v1/playlists/**",
            "/api/v1/comments",
            "/api/v1/comments/**",
            "/api/v1/reactions/videos/*/views",
            "/api/v1/analytics/trending",
            "/api/v1/recommendations/explore",
            "/api/v1/recommendations/trending",
            "/api/v1/recommendations/similar/**",
            "/api/v1/users/*");

    public JwtAuthenticationFilter(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String path = request.getPath().value();
        HttpMethod method = request.getMethod();

        // 1. Extract Authorization header or Query param
        String token = null;
        String authHeader = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            token = authHeader.substring(7);
        } else if (request.getQueryParams().containsKey("token")) {
            token = request.getQueryParams().getFirst("token");
        }

        // 2. Kiem tra public endpoints
        if (isPublicEndpoint(path, method)) {
            // Neu co token hop le tren public endpoint, van forward user info toi downstream
            if (token != null && jwtUtil.validateToken(token)) {
                String userId = jwtUtil.extractUserId(token);
                String email = jwtUtil.extractEmail(token);
                List<String> roles = jwtUtil.extractRoles(token);
                String displayName = jwtUtil.extractDisplayName(token);
                String avatar = jwtUtil.extractAvatar(token);

                ServerHttpRequest modifiedRequest = request.mutate()
                        .header("X-User-Id", userId)
                        .header("X-User-Email", email != null ? email : "")
                        .header("X-User-Roles", roles != null ? String.join(",", roles) : "")
                        .header("X-User-Display-Name", displayName != null ? java.net.URLEncoder.encode(displayName, java.nio.charset.StandardCharsets.UTF_8) : "")
                        .header("X-User-Avatar", avatar != null ? avatar : "")
                        .build();
                return chain.filter(exchange.mutate().request(modifiedRequest).build());
            }
            return chain.filter(exchange);
        }

        if (token == null) {
            log.warn("Missing or invalid Authorization header/token for path: {}", path);
            return onError(exchange, "Missing or invalid Authorization header/token",
                    HttpStatus.UNAUTHORIZED);
        }

        // 3. Validate JWT Token
        if (!jwtUtil.validateToken(token)) {
            log.warn("Invalid or expired JWT token for path: {}", path);
            return onError(exchange, "Invalid or expired token",
                    HttpStatus.UNAUTHORIZED);
        }

        // 4. Extract user info va forward toi downstream services qua headers
        String userId = jwtUtil.extractUserId(token);
        String email = jwtUtil.extractEmail(token);
        List<String> roles = jwtUtil.extractRoles(token);
        String displayName = jwtUtil.extractDisplayName(token);
        String avatar = jwtUtil.extractAvatar(token);

        log.info("Authenticated user: {} | Roles: {} | Path: {}", userId, roles, path);

        ServerHttpRequest modifiedRequest = request.mutate()
                .header("X-User-Id", userId)
                .header("X-User-Email", email != null ? email : "")
                .header("X-User-Roles", roles != null ? String.join(",", roles) : "")
                .header("X-User-Display-Name", displayName != null ? java.net.URLEncoder.encode(displayName, java.nio.charset.StandardCharsets.UTF_8) : "")
                .header("X-User-Avatar", avatar != null ? avatar : "")
                .build();

        return chain.filter(exchange.mutate().request(modifiedRequest).build());
    }

    /**
     * Kiem tra endpoint co phai public hay khong.
     * Su dung AntPathMatcher de ho tro wildcard patterns.
     */
    private boolean isPublicEndpoint(String path, HttpMethod method) {
        // Fully public endpoints (moi method)
        for (String pattern : PUBLIC_ENDPOINTS) {
            if (pathMatcher.match(pattern, path)) {
                return true;
            }
        }
        // GET-only public endpoints
        if (method == HttpMethod.GET) {
            for (String pattern : PUBLIC_GET_ENDPOINTS) {
                if (pathMatcher.match(pattern, path)) {
                    return true;
                }
            }
        }
        // POST-only public endpoints
        if (method == HttpMethod.POST) {
            for (String pattern : PUBLIC_POST_ENDPOINTS) {
                if (pathMatcher.match(pattern, path)) {
                    return true;
                }
            }
        }
        return false;
    }

    private Mono<Void> onError(ServerWebExchange exchange, String message, HttpStatus status) {
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(status);
        response.getHeaders().add("Content-Type", "application/json");

        String body = String.format(
                "{\"status\":\"ERROR\",\"code\":\"%s\",\"message\":\"%s\"}",
                status.getReasonPhrase(), message);

        return response.writeWith(
                Mono.just(response.bufferFactory().wrap(body.getBytes())));
    }

    @Override
    public int getOrder() {
        return -100; // Chay sau RequestId (-200), truoc Logging (0)
    }
}

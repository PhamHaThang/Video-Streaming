package com.streamingvideo.notification_service.security;

import com.streamingvideo.common_lib.constant.AppHeaders;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

@Slf4j
@Component
public class GatewayHeaderFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) throws ServletException, IOException {
        String userId = request.getHeader(AppHeaders.X_USER_ID);
        String roles = request.getHeader(AppHeaders.X_USER_ROLE);
        String email = request.getHeader(AppHeaders.X_USER_EMAIL);

        if (StringUtils.hasText(userId)) {
            // Parse roles từ header (comma-separated)
            List<SimpleGrantedAuthority> authorities = StringUtils.hasText(roles)
                    ? Arrays.stream(roles.split(","))
                    .map(String::trim)
                    .map(SimpleGrantedAuthority::new)
                    .toList()
                    : Collections.emptyList();
            var authentication = new UsernamePasswordAuthenticationToken(userId, null, authorities);
            SecurityContextHolder.getContext().setAuthentication(authentication);

            log.debug("Gateway headers → userId={}, roles={}, email={}",
                    userId, roles, email);
        }
        filterChain.doFilter(request, response);
    }
}

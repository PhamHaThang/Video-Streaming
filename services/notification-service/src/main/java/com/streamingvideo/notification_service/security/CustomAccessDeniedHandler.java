package com.streamingvideo.notification_service.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamingvideo.common_lib.dto.response.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * Handles 403 Forbidden — triggered when an authenticated user
 * tries to access a resource they don't have permission for
 * (e.g. non-ADMIN user accessing admin endpoints).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class CustomAccessDeniedHandler implements AccessDeniedHandler {

    private final ObjectMapper objectMapper;

    @Override
    public void handle(HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException accessDeniedException) throws IOException {

        log.warn("Access denied: {} {} — user lacks required authority",
                request.getMethod(), request.getRequestURI());

        response.setStatus(HttpStatus.FORBIDDEN.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");

        ApiResponse<Object> body = ApiResponse.error(
                HttpStatus.FORBIDDEN.value(),
                "Forbidden: You do not have permission to access this resource",
                null,
                request.getRequestURI());

        objectMapper.writeValue(response.getOutputStream(), body);
    }
}

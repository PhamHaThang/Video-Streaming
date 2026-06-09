package com.streamingvideo.video_service.config;

import com.streamingvideo.video_service.security.CustomAccessDeniedHandler;
import com.streamingvideo.video_service.security.CustomAuthenticationEntryPoint;
import com.streamingvideo.video_service.security.GatewayHeaderFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {
        private final GatewayHeaderFilter gatewayHeaderFilter;
        private final CustomAuthenticationEntryPoint authenticationEntryPoint;
        private final CustomAccessDeniedHandler accessDeniedHandler;

        @Bean
        public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
                http
                                .csrf(AbstractHttpConfigurer::disable)
                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                                .exceptionHandling(ex -> ex
                                                .authenticationEntryPoint(authenticationEntryPoint)
                                                .accessDeniedHandler(accessDeniedHandler))
                                .authorizeHttpRequests(auth -> auth
                                                // ── Public endpoints ──
                                                .requestMatchers(HttpMethod.GET, "/api/v1/videos/me").authenticated()
                                                .requestMatchers(HttpMethod.GET, "/api/v1/videos/feed/**").authenticated()
                                                .requestMatchers(HttpMethod.GET, "/api/v1/videos/**").permitAll()
                                                .requestMatchers(HttpMethod.POST, "/api/v1/videos/batch").permitAll()
                                                .requestMatchers(HttpMethod.GET, "/api/v1/categories/**").permitAll()
                                                .requestMatchers(HttpMethod.GET, "/api/v1/tags/**").permitAll()
                                                .requestMatchers("/api/v1/stream/**").permitAll()
                                                .requestMatchers("/internal/**").permitAll()
                                                .requestMatchers("/actuator/**").permitAll()
                                                .requestMatchers("/error").permitAll()
                                                // ── Authenticated endpoints ──
                                                .anyRequest().authenticated())
                                .addFilterBefore(gatewayHeaderFilter,
                                                UsernamePasswordAuthenticationFilter.class);
                return http.build();
        }
}

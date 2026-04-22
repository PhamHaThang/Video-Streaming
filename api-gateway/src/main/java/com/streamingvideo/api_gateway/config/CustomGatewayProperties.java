package com.streamingvideo.api_gateway.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Custom gateway properties tu application.yml.
 * Mapping tu prefix "app".
 */
@Data
@Configuration
@ConfigurationProperties(prefix = "app")
public class CustomGatewayProperties {

    private Jwt jwt = new Jwt();

    @Data
    public static class Jwt {
        /**
         * Base64-encoded secret key cho JWT validation.
         */
        private String secret;
    }
}

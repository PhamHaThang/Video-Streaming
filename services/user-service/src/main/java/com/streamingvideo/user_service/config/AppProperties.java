package com.streamingvideo.user_service.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "app")
public class AppProperties {
    private Jwt jwt = new Jwt();
    private OAuth2 oauth2 = new OAuth2();
    private Minio minio = new Minio();

    @Data
    public static class Jwt {
        private String secret;
        private long accessTokenExpirationMs = 900000;
        private long refreshTokenExpirationMs = 604800000;
    }

    @Data
    public static class OAuth2 {
        private Google google = new Google();
        private Github github = new Github();

        @Data
        public static class Google {
            private String clientId;
            private String clientSecret;
            private String redirectUri;
        }

        @Data
        public static class Github {
            private String clientId;
            private String clientSecret;
            private String redirectUri;
        }
    }


    @Data
    public static class Minio {
        private String endpoint;
        private String publicEndpoint;
        private String accessKey;
        private String secretKey;
        private String bucketName;
    }
}

package com.streamingvideo.user_service.dto.request;

import jakarta.validation.constraints.NotBlank;

public class OAuth2Request {
    @NotBlank(message = "ID Token không được để trống")
    private String idToken;
}

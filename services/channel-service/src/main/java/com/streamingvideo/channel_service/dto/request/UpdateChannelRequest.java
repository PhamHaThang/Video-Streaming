package com.streamingvideo.channel_service.dto.request;


import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateChannelRequest {
    @Size(max = 100, message = "Tên kênh không được vượt quá 100 ký tự")
    private String channelName;
    @Size(max = 5000, message = "Mô tả không được vượt quá 5000 ký tự")
    private String description;
    private String avatarUrl;
    private String bannerUrl;
    private Map<String, String> socialLinks;
}

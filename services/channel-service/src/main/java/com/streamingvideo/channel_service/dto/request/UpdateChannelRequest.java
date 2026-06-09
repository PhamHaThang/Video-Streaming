package com.streamingvideo.channel_service.dto.request;


import jakarta.validation.constraints.Pattern;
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
    
    @Size(min = 3, max = 50, message = "Handle phải có độ dài từ 3 đến 50 ký tự")
    @Pattern(regexp = "^@[a-zA-Z0-9_]+$", message = "Handle phải bắt đầu bằng '@' và chỉ chứa chữ cái, số và dấu gạch dưới")
    private String handle;
}

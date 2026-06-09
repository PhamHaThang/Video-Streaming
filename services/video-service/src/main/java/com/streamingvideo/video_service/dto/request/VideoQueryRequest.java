package com.streamingvideo.video_service.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoQueryRequest {
    @NotEmpty(message = "Danh sách video không được để trống")
    @Size(max = 100, message = "Chỉ được truy vấn tối đa 100 video mỗi lần")
    private List<UUID> ids;
}

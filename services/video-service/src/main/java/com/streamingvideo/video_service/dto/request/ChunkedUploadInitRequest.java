package com.streamingvideo.video_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChunkedUploadInitRequest {
    @NotBlank(message = "File name không được để trống")
    private String fileName;

    @Positive(message = "File size phải là số dương")
    private long fileSize;

    private String contentType;
}

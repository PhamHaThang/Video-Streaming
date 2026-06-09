package com.streamingvideo.video_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateCategoryRequest {
    @NotBlank(message = "Tên danh mục không được để trống")
    @Size(min = 1, max = 100, message = "Tên danh mục phải từ 1-100 ký tự")
    private String name;

    @NotBlank(message = "Slug không được để trống")
    @Size(min = 1, max = 100, message = "Slug phải từ 1-100 ký tự")
    private String slug;

    @Size(max = 5000, message = "Mô tả không được vượt quá 5000 ký tự")
    private String description;

    @Size(max = 500, message = "URL icon không được vượt quá 500 ký tự")
    private String iconUrl;

    private Integer sortOrder = 0;
}

package com.streamingvideo.video_service.mapper;

import com.streamingvideo.video_service.dto.response.CategoryResponse;
import com.streamingvideo.video_service.entity.Category;

public class CategoryMapper {
    public static CategoryResponse toCategoryResponse(Category category) {
        return CategoryResponse.builder()
                .id(category.getId())
                .name(category.getName())
                .description(category.getDescription())
                .slug(category.getSlug())
                .iconUrl(category.getIconUrl())
                .sortOrder(category.getSortOrder())
                .build();
    }
}

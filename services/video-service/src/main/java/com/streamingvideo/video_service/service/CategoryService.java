package com.streamingvideo.video_service.service;

import com.streamingvideo.video_service.dto.response.CategoryResponse;

import java.util.List;

public interface CategoryService {
    List<CategoryResponse> getAllCategories();

    CategoryResponse getCategoryBySlug(String slug);
}

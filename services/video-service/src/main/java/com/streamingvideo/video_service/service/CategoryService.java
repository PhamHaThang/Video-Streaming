package com.streamingvideo.video_service.service;

import com.streamingvideo.video_service.dto.request.CreateCategoryRequest;
import com.streamingvideo.video_service.dto.request.UpdateCategoryRequest;
import com.streamingvideo.video_service.dto.response.CategoryResponse;

import java.util.List;
import java.util.UUID;

public interface CategoryService {
    // Public methods
    List<CategoryResponse> getAllCategories();

    CategoryResponse getCategoryBySlug(String slug);

    // Admin methods
    CategoryResponse createCategory(CreateCategoryRequest request);

    CategoryResponse updateCategory(UUID id, UpdateCategoryRequest request);

    void deleteCategory(UUID id);
}

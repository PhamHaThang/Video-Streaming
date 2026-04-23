package com.streamingvideo.video_service.service.impl;

import com.streamingvideo.common_lib.exception.AppException;
import com.streamingvideo.common_lib.exception.ErrorCode;
import com.streamingvideo.video_service.dto.response.CategoryResponse;
import com.streamingvideo.video_service.mapper.CategoryMapper;
import com.streamingvideo.video_service.repository.CategoryRepository;
import com.streamingvideo.video_service.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {
    private final CategoryRepository categoryRepository;

    @Override
    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAllByOrderBySortOrderAsc()
                .stream()
                .map(CategoryMapper::toCategoryResponse)
                .toList();
    }

    @Override
    public CategoryResponse getCategoryBySlug(String slug) {
        return categoryRepository.findBySlug(slug)
                .map(CategoryMapper::toCategoryResponse)
                .orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));
    }
}

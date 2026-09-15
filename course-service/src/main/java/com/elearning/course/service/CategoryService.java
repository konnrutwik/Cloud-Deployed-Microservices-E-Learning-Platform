package com.elearning.course.service;

import com.elearning.course.dto.CategoryRequest;
import com.elearning.course.dto.CategoryResponse;

import java.util.List;

public interface CategoryService {
    List<CategoryResponse> getAllCategories();
    CategoryResponse createCategory(CategoryRequest request);
}

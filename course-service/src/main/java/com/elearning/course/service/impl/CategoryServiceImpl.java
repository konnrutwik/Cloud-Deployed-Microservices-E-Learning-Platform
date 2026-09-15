package com.elearning.course.service.impl;

import com.elearning.course.dto.CategoryRequest;
import com.elearning.course.dto.CategoryResponse;
import com.elearning.course.entity.Category;
import com.elearning.course.exception.DuplicateResourceException;
import com.elearning.course.repository.CategoryRepository;
import com.elearning.course.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;

    @Override
    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAll().stream()
                .map(c -> CategoryResponse.builder().id(c.getId()).name(c.getName()).description(c.getDescription()).build())
                .collect(Collectors.toList());
    }

    @Override
    public CategoryResponse createCategory(CategoryRequest request) {
        if (categoryRepository.existsByName(request.getName())) {
            throw new DuplicateResourceException("A category with this name already exists");
        }
        Category category = Category.builder().name(request.getName()).description(request.getDescription()).build();
        category = categoryRepository.save(category);
        return CategoryResponse.builder().id(category.getId()).name(category.getName()).description(category.getDescription()).build();
    }
}

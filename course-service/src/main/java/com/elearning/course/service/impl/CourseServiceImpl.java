package com.elearning.course.service.impl;

import com.elearning.course.client.AuthServiceClient;
import com.elearning.course.dto.CourseRequest;
import com.elearning.course.dto.CourseResponse;
import com.elearning.course.dto.ModuleResponse;
import com.elearning.course.dto.UserSummary;
import com.elearning.course.entity.Category;
import com.elearning.course.entity.Course;
import com.elearning.course.exception.ResourceNotFoundException;
import com.elearning.course.exception.UnauthorizedActionException;
import com.elearning.course.repository.CategoryRepository;
import com.elearning.course.repository.CourseRepository;
import com.elearning.course.repository.EnrollmentRepository;
import com.elearning.course.service.CourseService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CourseServiceImpl implements CourseService {

    private final CourseRepository courseRepository;
    private final CategoryRepository categoryRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AuthServiceClient authServiceClient;

    @Override
    public Page<CourseResponse> getAllCourses(Pageable pageable, String search, Long categoryId) {
        Page<Course> page;
        if (search != null && !search.isBlank()) {
            page = courseRepository.findByTitleContainingIgnoreCaseAndPublishedTrue(search, pageable);
        } else if (categoryId != null) {
            page = courseRepository.findByCategoryIdAndPublishedTrue(categoryId, pageable);
        } else {
            page = courseRepository.findByPublishedTrue(pageable);
        }
        return page.map(this::toResponse);
    }

    @Override
    public CourseResponse getCourseById(Long id, Long currentUserId) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
        return toDetailedResponse(course);
    }

    @Override
    @Transactional
    public CourseResponse createCourse(CourseRequest request, Long instructorId, String authorizationHeader) {
        Category category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + request.getCategoryId()));
        }

        // Feign call to auth-service to resolve the instructor's display name
        String instructorName = resolveUserName(instructorId, authorizationHeader);

        Course course = Course.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .instructorId(instructorId)
                .instructorName(instructorName)
                .category(category)
                .price(request.getPrice() != null ? request.getPrice() : BigDecimal.ZERO)
                .thumbnailUrl(request.getThumbnailUrl())
                .published(request.getPublished() == null || request.getPublished())
                .build();

        course = courseRepository.save(course);
        return toResponse(course);
    }

    @Override
    @Transactional
    public CourseResponse updateCourse(Long id, CourseRequest request, Long instructorId, String role) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));

        assertOwnerOrAdmin(course, instructorId, role);

        course.setTitle(request.getTitle());
        course.setDescription(request.getDescription());
        if (request.getPrice() != null) {
            course.setPrice(request.getPrice());
        }
        if (request.getThumbnailUrl() != null) {
            course.setThumbnailUrl(request.getThumbnailUrl());
        }
        if (request.getPublished() != null) {
            course.setPublished(request.getPublished());
        }
        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + request.getCategoryId()));
            course.setCategory(category);
        }

        return toResponse(courseRepository.save(course));
    }

    @Override
    @Transactional
    public void deleteCourse(Long id, Long instructorId, String role) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
        assertOwnerOrAdmin(course, instructorId, role);
        courseRepository.delete(course);
    }

    @Override
    public List<CourseResponse> getCoursesByInstructor(Long instructorId) {
        return courseRepository.findByInstructorId(instructorId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private String resolveUserName(Long userId, String authorizationHeader) {
        try {
            UserSummary user = authServiceClient.getUserById(userId, authorizationHeader);
            return user.getFirstName() + " " + user.getLastName();
        } catch (Exception e) {
            log.warn("Could not resolve display name for user {} via auth-service: {}", userId, e.getMessage());
            return "Instructor #" + userId;
        }
    }

    private void assertOwnerOrAdmin(Course course, Long userId, String role) {
        boolean isAdmin = "ADMIN".equals(role);
        boolean isOwner = course.getInstructorId().equals(userId);
        if (!isAdmin && !isOwner) {
            throw new UnauthorizedActionException("You are not allowed to modify this course");
        }
    }

    private CourseResponse toResponse(Course course) {
        long enrollmentCount = enrollmentRepository.countByCourseId(course.getId());
        return CourseResponse.builder()
                .id(course.getId())
                .title(course.getTitle())
                .description(course.getDescription())
                .instructorId(course.getInstructorId())
                .instructorName(course.getInstructorName())
                .categoryId(course.getCategory() != null ? course.getCategory().getId() : null)
                .categoryName(course.getCategory() != null ? course.getCategory().getName() : null)
                .price(course.getPrice())
                .thumbnailUrl(course.getThumbnailUrl())
                .published(course.isPublished())
                .moduleCount(course.getModules() != null ? course.getModules().size() : 0)
                .enrollmentCount(enrollmentCount)
                .createdAt(course.getCreatedAt())
                .build();
    }

    private CourseResponse toDetailedResponse(Course course) {
        CourseResponse response = toResponse(course);
        List<ModuleResponse> modules = course.getModules().stream()
                .map(m -> ModuleResponse.builder()
                        .id(m.getId())
                        .courseId(course.getId())
                        .title(m.getTitle())
                        .content(m.getContent())
                        .moduleOrder(m.getModuleOrder())
                        .build())
                .collect(Collectors.toList());
        response.setModules(modules);
        return response;
    }
}

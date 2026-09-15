package com.elearning.course.controller;

import com.elearning.course.dto.CourseResponse;
import com.elearning.course.entity.Course;
import com.elearning.course.repository.CourseRepository;
import com.elearning.course.repository.EnrollmentRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin", description = "Platform-wide course administration")
public class AdminController {

    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    @GetMapping("/courses")
    @Operation(summary = "[Admin] List every course on the platform")
    public List<CourseResponse> getAllCourses() {
        return courseRepository.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    @DeleteMapping("/courses/{id}")
    @Operation(summary = "[Admin] Force-delete any course")
    public ResponseEntity<Void> deleteCourse(@PathVariable Long id) {
        courseRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stats")
    @Operation(summary = "[Admin] Course/enrollment counters for the platform statistics dashboard")
    public java.util.Map<String, Long> getCourseStats() {
        return java.util.Map.of(
                "totalCourses", courseRepository.count(),
                "totalEnrollments", enrollmentRepository.count()
        );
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
}

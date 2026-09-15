package com.elearning.course.controller;

import com.elearning.course.dto.CourseRequest;
import com.elearning.course.dto.CourseResponse;
import com.elearning.course.security.JwtUserPrincipal;
import com.elearning.course.service.CourseService;
import com.elearning.course.util.AuthContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
@Tag(name = "Courses", description = "Course browsing and management")
public class CourseController {

    private final CourseService courseService;
    private final AuthContext authContext;

    @GetMapping
    @Operation(summary = "Browse / search published courses (paginated)")
    public Page<CourseResponse> getAllCourses(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId,
            @Parameter(description = "Zero-based page index") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size);
        return courseService.getAllCourses(pageable, search, categoryId);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get course details including modules")
    public CourseResponse getCourseById(@PathVariable Long id, Authentication authentication) {
        Long userId = authentication != null ? authContext.getPrincipal(authentication).getUserId() : null;
        return courseService.getCourseById(id, userId);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "[Instructor] List courses created by the authenticated instructor")
    public java.util.List<CourseResponse> myCourses(Authentication authentication) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        return courseService.getCoursesByInstructor(principal.getUserId());
    }

    @PostMapping
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "[Instructor] Create a new course")
    public ResponseEntity<CourseResponse> createCourse(@Valid @RequestBody CourseRequest request, Authentication authentication,
                                                         @RequestHeader("Authorization") String authorization) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        CourseResponse response = courseService.createCourse(request, principal.getUserId(), authorization);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('INSTRUCTOR','ADMIN')")
    @Operation(summary = "[Instructor/Admin] Update a course")
    public CourseResponse updateCourse(@PathVariable Long id, @Valid @RequestBody CourseRequest request, Authentication authentication) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        return courseService.updateCourse(id, request, principal.getUserId(), principal.getRole());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('INSTRUCTOR','ADMIN')")
    @Operation(summary = "[Instructor/Admin] Delete a course")
    public ResponseEntity<Void> deleteCourse(@PathVariable Long id, Authentication authentication) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        courseService.deleteCourse(id, principal.getUserId(), principal.getRole());
        return ResponseEntity.noContent().build();
    }
}

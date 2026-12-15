package com.skillbridge.course.controller;

import com.skillbridge.course.dto.CourseResponse;
import com.skillbridge.course.dto.CreateCourseRequest;
import com.skillbridge.course.dto.EnrollRequest;
import com.skillbridge.course.service.CourseService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/courses")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    @GetMapping
    public ResponseEntity<List<CourseResponse>> getPublishedCourses() {
        return ResponseEntity.ok(courseService.getPublishedCourses());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CourseResponse> getCourseById(@PathVariable Long id) {
        return ResponseEntity.ok(courseService.getCourseById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'REVIEWER')")
    public ResponseEntity<CourseResponse> createCourse(
        @Valid @RequestBody CreateCourseRequest request,
        Authentication authentication
    ) {
        CourseResponse created = courseService.createCourse(request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/enroll")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<CourseResponse> enroll(
        @Valid @RequestBody EnrollRequest request,
        Authentication authentication
    ) {
        CourseResponse enrolled = courseService.enrollStudent(request.courseId(), authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(enrolled);
    }

    @GetMapping("/enrolled/me")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<List<CourseResponse>> myEnrollments(Authentication authentication) {
        return ResponseEntity.ok(courseService.getEnrolledCourses(authentication.getName()));
    }
}

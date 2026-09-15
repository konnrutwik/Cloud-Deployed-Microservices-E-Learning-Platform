package com.elearning.course.controller;

import com.elearning.course.dto.EnrollmentResponse;
import com.elearning.course.dto.StudentSummaryResponse;
import com.elearning.course.security.JwtUserPrincipal;
import com.elearning.course.service.EnrollmentService;
import com.elearning.course.util.AuthContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Enrollments", description = "Course enrollment endpoints")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;
    private final AuthContext authContext;

    @PostMapping("/api/courses/{id}/enroll")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "[Student] Enroll in a course")
    public ResponseEntity<EnrollmentResponse> enroll(@PathVariable Long id, Authentication authentication,
                                                       @RequestHeader("Authorization") String authorization) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        EnrollmentResponse response = enrollmentService.enroll(id, principal.getUserId(), principal.getEmail(), authorization);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/api/enrollments/my-courses")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "[Student] List courses the authenticated student is enrolled in")
    public List<EnrollmentResponse> myCourses(Authentication authentication) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        return enrollmentService.getMyCourses(principal.getUserId());
    }

    @GetMapping("/api/courses/{id}/students")
    @PreAuthorize("hasAnyRole('INSTRUCTOR','ADMIN')")
    @Operation(summary = "[Instructor/Admin] List students enrolled in a course with their progress")
    public List<StudentSummaryResponse> getEnrolledStudents(@PathVariable Long id, Authentication authentication,
                                                              @RequestHeader("Authorization") String authorization) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        return enrollmentService.getEnrolledStudents(id, principal.getUserId(), principal.getRole(), authorization);
    }
}

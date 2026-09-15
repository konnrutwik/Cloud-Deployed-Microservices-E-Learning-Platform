package com.elearning.course.controller;

import com.elearning.course.dto.InstructorAnalyticsResponse;
import com.elearning.course.dto.StudentAnalyticsResponse;
import com.elearning.course.security.JwtUserPrincipal;
import com.elearning.course.service.AnalyticsService;
import com.elearning.course.util.AuthContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
@Tag(name = "Analytics", description = "Dashboard analytics for students and instructors")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final AuthContext authContext;

    @GetMapping("/student")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "[Student] Get personal learning analytics")
    public StudentAnalyticsResponse getStudentAnalytics(Authentication authentication) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        return analyticsService.getStudentAnalytics(principal.getUserId());
    }

    @GetMapping("/instructor")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    @Operation(summary = "[Instructor] Get teaching analytics")
    public InstructorAnalyticsResponse getInstructorAnalytics(Authentication authentication) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        return analyticsService.getInstructorAnalytics(principal.getUserId());
    }
}

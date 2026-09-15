package com.elearning.course.controller;

import com.elearning.course.dto.ProgressRequest;
import com.elearning.course.dto.ProgressResponse;
import com.elearning.course.security.JwtUserPrincipal;
import com.elearning.course.service.ProgressService;
import com.elearning.course.util.AuthContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/progress")
@RequiredArgsConstructor
@Tag(name = "Progress", description = "Student module completion tracking")
public class ProgressController {

    private final ProgressService progressService;
    private final AuthContext authContext;

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "[Student] Mark a module as completed")
    public ResponseEntity<ProgressResponse> markCompleted(@Valid @RequestBody ProgressRequest request,
                                                            Authentication authentication,
                                                            @RequestHeader("Authorization") String authorization) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        ProgressResponse response = progressService.markModuleCompleted(request, principal.getUserId(), principal.getEmail(), authorization);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/course/{courseId}")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "[Student] Get progress percentage for a course")
    public ProgressResponse getProgress(@PathVariable Long courseId, Authentication authentication) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        return progressService.getProgressForCourse(courseId, principal.getUserId());
    }
}

package com.skillbridge.course.controller;

import com.skillbridge.course.dto.CourseResponse;
import com.skillbridge.course.dto.CreateCourseRequest;
import com.skillbridge.course.dto.EnrollRequest;
import com.skillbridge.course.entity.ModuleDoubt;
import com.skillbridge.course.entity.QuizAttempt;
import com.skillbridge.course.service.CourseService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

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
        @RequestHeader(value = "Authorization", required = false) String authHeader,
        Authentication authentication
    ) {
        CourseResponse enrolled = courseService.enrollStudent(request.courseId(), authentication.getName(), authHeader);
        return ResponseEntity.status(HttpStatus.CREATED).body(enrolled);
    }

    @GetMapping("/enrolled/me")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<List<CourseResponse>> myEnrollments(Authentication authentication) {
        return ResponseEntity.ok(courseService.getEnrolledCourses(authentication.getName()));
    }

    @GetMapping("/modules/{moduleId}/doubts")
    public ResponseEntity<List<ModuleDoubt>> getModuleDoubts(@PathVariable Long moduleId) {
        return ResponseEntity.ok(courseService.getModuleDoubts(moduleId));
    }

    @PostMapping("/modules/{moduleId}/doubts")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ModuleDoubt> askModuleDoubt(
        @PathVariable Long moduleId,
        @RequestBody Map<String, String> payload,
        Authentication authentication
    ) {
        String question = payload.getOrDefault("question", "");
        ModuleDoubt created = courseService.askModuleDoubt(moduleId, authentication.getName(), question);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/doubts/{doubtId}/answer")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ModuleDoubt> answerModuleDoubt(
        @PathVariable Long doubtId,
        @RequestBody Map<String, String> payload,
        @RequestHeader(value = "Authorization", required = false) String authHeader,
        Authentication authentication
    ) {
        String answer = payload.getOrDefault("answer", "");
        return ResponseEntity.ok(courseService.answerModuleDoubt(doubtId, authentication.getName(), answer, authHeader));
    }

    @GetMapping("/progress/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<Long>> getMyProgress(Authentication authentication) {
        return ResponseEntity.ok(courseService.getCompletedModuleIds(authentication.getName()));
    }

    @PostMapping("/modules/{moduleId}/toggle-complete")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> toggleModuleComplete(
        @PathVariable Long moduleId,
        Authentication authentication
    ) {
        return ResponseEntity.ok(courseService.toggleModuleComplete(moduleId, authentication.getName()));
    }

    @GetMapping("/quizzes")
    public ResponseEntity<Map<String, List<Map<String, Object>>>> getQuizzes() {
        return ResponseEntity.ok(courseService.getAllQuizzesGrouped());
    }

    @PostMapping("/quizzes/submit")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<QuizAttempt> submitQuiz(
        @RequestBody Map<String, Object> payload,
        Authentication authentication
    ) {
        String topic = String.valueOf(payload.getOrDefault("topic", "General"));
        int score = Integer.parseInt(String.valueOf(payload.getOrDefault("score", 0)));
        int total = Integer.parseInt(String.valueOf(payload.getOrDefault("total", 1)));
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(courseService.submitQuizAttempt(authentication.getName(), topic, score, total));
    }

    @GetMapping("/quizzes/my-stats")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> myQuizStats(Authentication authentication) {
        return ResponseEntity.ok(courseService.getMyQuizStats(authentication.getName()));
    }

    @GetMapping("/{courseId}/certificate")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> getCertificate(
        @PathVariable Long courseId,
        Authentication authentication
    ) {
        try {
            return ResponseEntity.ok(courseService.generateCertificate(courseId, authentication.getName()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/admin/overview")
    @PreAuthorize("hasAnyRole('ADMIN', 'REVIEWER')")
    public ResponseEntity<Map<String, Object>> getAdminOverview() {
        return ResponseEntity.ok(courseService.getAdminOverview());
    }

    @DeleteMapping("/admin/enrollments/{enrollmentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'REVIEWER')")
    public ResponseEntity<Void> removeEnrollment(@PathVariable Long enrollmentId) {
        courseService.removeEnrollment(enrollmentId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteCourse(@PathVariable Long id) {
        courseService.deleteCourse(id);
        return ResponseEntity.noContent().build();
    }
}

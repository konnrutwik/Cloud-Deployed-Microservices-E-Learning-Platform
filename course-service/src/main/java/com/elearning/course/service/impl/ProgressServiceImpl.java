package com.elearning.course.service.impl;

import com.elearning.course.client.AuthServiceClient;
import com.elearning.course.dto.ProgressRequest;
import com.elearning.course.dto.ProgressResponse;
import com.elearning.course.dto.UserSummary;
import com.elearning.course.entity.Course;
import com.elearning.course.entity.Module;
import com.elearning.course.entity.Progress;
import com.elearning.course.exception.DuplicateResourceException;
import com.elearning.course.exception.ResourceNotFoundException;
import com.elearning.course.exception.UnauthorizedActionException;
import com.elearning.course.repository.CourseRepository;
import com.elearning.course.repository.EnrollmentRepository;
import com.elearning.course.repository.ModuleRepository;
import com.elearning.course.repository.ProgressRepository;
import com.elearning.course.service.NotificationClient;
import com.elearning.course.service.ProgressService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProgressServiceImpl implements ProgressService {

    private final ProgressRepository progressRepository;
    private final ModuleRepository moduleRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final NotificationClient notificationClient;
    private final AuthServiceClient authServiceClient;

    @Override
    @Transactional
    public ProgressResponse markModuleCompleted(ProgressRequest request, Long studentId, String studentEmail, String authorizationHeader) {
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));

        Module module = moduleRepository.findById(request.getModuleId())
                .orElseThrow(() -> new ResourceNotFoundException("Module not found with id: " + request.getModuleId()));

        if (!enrollmentRepository.existsByStudentIdAndCourseId(studentId, course.getId())) {
            throw new UnauthorizedActionException("You must be enrolled in this course to track progress");
        }

        if (progressRepository.existsByStudentIdAndModuleId(studentId, module.getId())) {
            throw new DuplicateResourceException("This module has already been marked as completed");
        }

        Progress progress = Progress.builder()
                .studentId(studentId)
                .courseId(course.getId())
                .moduleId(module.getId())
                .completed(true)
                .build();
        progressRepository.save(progress);

        ProgressResponse response = buildProgressResponse(course.getId(), studentId);

        if (response.getProgressPercentage() >= 100.0) {
            String studentName = resolveUserName(studentId, authorizationHeader);
            notificationClient.sendCompletionNotification(studentId, studentEmail, studentName, course.getTitle());
        }

        return response;
    }

    @Override
    public ProgressResponse getProgressForCourse(Long courseId, Long studentId) {
        return buildProgressResponse(courseId, studentId);
    }

    private String resolveUserName(Long userId, String authorizationHeader) {
        try {
            UserSummary user = authServiceClient.getUserById(userId, authorizationHeader);
            return user.getFirstName() + " " + user.getLastName();
        } catch (Exception e) {
            log.warn("Could not resolve user {} via auth-service: {}", userId, e.getMessage());
            return "Student #" + userId;
        }
    }

    private ProgressResponse buildProgressResponse(Long courseId, Long studentId) {
        long totalModules = moduleRepository.countByCourseId(courseId);
        long completedModules = progressRepository.countByStudentIdAndCourseId(studentId, courseId);
        double percentage = totalModules == 0 ? 0 : (completedModules * 100.0) / totalModules;

        return ProgressResponse.builder()
                .courseId(courseId)
                .totalModules((int) totalModules)
                .completedModules((int) completedModules)
                .progressPercentage(Math.round(percentage * 100.0) / 100.0)
                .build();
    }
}

package com.elearning.course.service.impl;

import com.elearning.course.client.AuthServiceClient;
import com.elearning.course.dto.CourseResponse;
import com.elearning.course.dto.EnrollmentResponse;
import com.elearning.course.dto.StudentSummaryResponse;
import com.elearning.course.dto.UserSummary;
import com.elearning.course.entity.Course;
import com.elearning.course.entity.Enrollment;
import com.elearning.course.exception.DuplicateResourceException;
import com.elearning.course.exception.ResourceNotFoundException;
import com.elearning.course.exception.UnauthorizedActionException;
import com.elearning.course.repository.CourseRepository;
import com.elearning.course.repository.EnrollmentRepository;
import com.elearning.course.repository.ModuleRepository;
import com.elearning.course.repository.ProgressRepository;
import com.elearning.course.service.EnrollmentService;
import com.elearning.course.service.NotificationClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class EnrollmentServiceImpl implements EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final ModuleRepository moduleRepository;
    private final ProgressRepository progressRepository;
    private final NotificationClient notificationClient;
    private final AuthServiceClient authServiceClient;

    @Override
    @Transactional
    public EnrollmentResponse enroll(Long courseId, Long studentId, String studentEmail, String authorizationHeader) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));

        if (enrollmentRepository.existsByStudentIdAndCourseId(studentId, courseId)) {
            throw new DuplicateResourceException("You are already enrolled in this course");
        }

        Enrollment enrollment = Enrollment.builder()
                .studentId(studentId)
                .course(course)
                .build();
        enrollment = enrollmentRepository.save(enrollment);

        String studentName = resolveUserName(studentId, authorizationHeader);
        notificationClient.sendEnrollmentNotification(studentId, studentEmail, studentName, course.getTitle());

        return toResponse(enrollment);
    }

    @Override
    public List<EnrollmentResponse> getMyCourses(Long studentId) {
        return enrollmentRepository.findByStudentId(studentId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<StudentSummaryResponse> getEnrolledStudents(Long courseId, Long instructorId, String role, String authorizationHeader) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));

        boolean isAdmin = "ADMIN".equals(role);
        if (!isAdmin && !course.getInstructorId().equals(instructorId)) {
            throw new UnauthorizedActionException("You are not allowed to view students for this course");
        }

        long totalModules = moduleRepository.countByCourseId(courseId);

        return enrollmentRepository.findByCourseId(courseId).stream()
                .map(e -> {
                    long completed = progressRepository.countByStudentIdAndCourseId(e.getStudentId(), courseId);
                    double pct = totalModules == 0 ? 0 : (completed * 100.0) / totalModules;
                    UserSummary user = fetchUser(e.getStudentId(), authorizationHeader);
                    return StudentSummaryResponse.builder()
                            .studentId(e.getStudentId())
                            .studentName(user != null ? user.getFirstName() + " " + user.getLastName() : "Student #" + e.getStudentId())
                            .studentEmail(user != null ? user.getEmail() : null)
                            .progressPercentage(Math.round(pct * 100.0) / 100.0)
                            .build();
                })
                .collect(Collectors.toList());
    }

    private String resolveUserName(Long userId, String authorizationHeader) {
        UserSummary user = fetchUser(userId, authorizationHeader);
        return user != null ? user.getFirstName() + " " + user.getLastName() : "Student #" + userId;
    }

    private UserSummary fetchUser(Long userId, String authorizationHeader) {
        try {
            return authServiceClient.getUserById(userId, authorizationHeader);
        } catch (Exception e) {
            log.warn("Could not resolve user {} via auth-service: {}", userId, e.getMessage());
            return null;
        }
    }

    private EnrollmentResponse toResponse(Enrollment enrollment) {
        Course course = enrollment.getCourse();
        long totalModules = moduleRepository.countByCourseId(course.getId());
        long completed = progressRepository.countByStudentIdAndCourseId(enrollment.getStudentId(), course.getId());
        double pct = totalModules == 0 ? 0 : (completed * 100.0) / totalModules;

        CourseResponse courseResponse = CourseResponse.builder()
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
                .moduleCount((int) totalModules)
                .createdAt(course.getCreatedAt())
                .build();

        return EnrollmentResponse.builder()
                .id(enrollment.getId())
                .studentId(enrollment.getStudentId())
                .course(courseResponse)
                .progressPercentage(Math.round(pct * 100.0) / 100.0)
                .enrolledAt(enrollment.getEnrolledAt())
                .build();
    }
}

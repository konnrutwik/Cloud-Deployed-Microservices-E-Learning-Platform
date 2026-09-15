package com.elearning.course.service;

import com.elearning.course.dto.EnrollmentResponse;
import com.elearning.course.dto.StudentSummaryResponse;

import java.util.List;

public interface EnrollmentService {
    EnrollmentResponse enroll(Long courseId, Long studentId, String studentEmail, String authorizationHeader);
    List<EnrollmentResponse> getMyCourses(Long studentId);
    List<StudentSummaryResponse> getEnrolledStudents(Long courseId, Long instructorId, String role, String authorizationHeader);
}

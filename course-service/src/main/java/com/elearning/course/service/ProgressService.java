package com.elearning.course.service;

import com.elearning.course.dto.ProgressRequest;
import com.elearning.course.dto.ProgressResponse;

public interface ProgressService {
    ProgressResponse markModuleCompleted(ProgressRequest request, Long studentId, String studentEmail, String authorizationHeader);
    ProgressResponse getProgressForCourse(Long courseId, Long studentId);
}

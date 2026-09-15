package com.elearning.course.service;

import com.elearning.course.dto.InstructorAnalyticsResponse;
import com.elearning.course.dto.StudentAnalyticsResponse;

public interface AnalyticsService {
    StudentAnalyticsResponse getStudentAnalytics(Long studentId);
    InstructorAnalyticsResponse getInstructorAnalytics(Long instructorId);
}

package com.elearning.course.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InstructorAnalyticsResponse {
    private long totalCourses;
    private long totalStudents;
    private long totalEnrollments;
}

package com.elearning.course.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentAnalyticsResponse {
    private long totalEnrolledCourses;
    private long completedCourses;
    private long inProgressCourses;
    private double averageProgress;
}

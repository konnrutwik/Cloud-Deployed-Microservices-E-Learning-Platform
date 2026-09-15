package com.elearning.course.service.impl;

import com.elearning.course.dto.InstructorAnalyticsResponse;
import com.elearning.course.dto.StudentAnalyticsResponse;
import com.elearning.course.entity.Course;
import com.elearning.course.entity.Enrollment;
import com.elearning.course.repository.CourseRepository;
import com.elearning.course.repository.EnrollmentRepository;
import com.elearning.course.repository.ModuleRepository;
import com.elearning.course.repository.ProgressRepository;
import com.elearning.course.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AnalyticsServiceImpl implements AnalyticsService {

    private final EnrollmentRepository enrollmentRepository;
    private final ModuleRepository moduleRepository;
    private final ProgressRepository progressRepository;
    private final CourseRepository courseRepository;

    @Override
    public StudentAnalyticsResponse getStudentAnalytics(Long studentId) {
        List<Enrollment> enrollments = enrollmentRepository.findByStudentId(studentId);

        long total = enrollments.size();
        long completed = 0;
        long inProgress = 0;
        double progressSum = 0;

        for (Enrollment e : enrollments) {
            long totalModules = moduleRepository.countByCourseId(e.getCourse().getId());
            long completedModules = progressRepository.countByStudentIdAndCourseId(studentId, e.getCourse().getId());
            double pct = totalModules == 0 ? 0 : (completedModules * 100.0) / totalModules;
            progressSum += pct;
            if (pct >= 100.0) {
                completed++;
            } else if (pct > 0) {
                inProgress++;
            }
        }

        double avg = total == 0 ? 0 : progressSum / total;

        return StudentAnalyticsResponse.builder()
                .totalEnrolledCourses(total)
                .completedCourses(completed)
                .inProgressCourses(inProgress)
                .averageProgress(Math.round(avg * 100.0) / 100.0)
                .build();
    }

    @Override
    public InstructorAnalyticsResponse getInstructorAnalytics(Long instructorId) {
        List<Course> courses = courseRepository.findByInstructorId(instructorId);
        long totalCourses = courses.size();

        long totalEnrollments = 0;
        long totalStudents = 0;
        for (Course c : courses) {
            long count = enrollmentRepository.countByCourseId(c.getId());
            totalEnrollments += count;
            totalStudents += count; // simple model: not de-duplicating across courses
        }

        return InstructorAnalyticsResponse.builder()
                .totalCourses(totalCourses)
                .totalStudents(totalStudents)
                .totalEnrollments(totalEnrollments)
                .build();
    }
}

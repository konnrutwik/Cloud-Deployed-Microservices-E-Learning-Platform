package com.skillbridge.course.repository;

import com.skillbridge.course.entity.Course;
import com.skillbridge.course.entity.CourseStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {
    boolean existsByTitleIgnoreCase(String title);
    List<Course> findByStatus(CourseStatus status);
}

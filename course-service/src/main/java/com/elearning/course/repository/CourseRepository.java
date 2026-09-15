package com.elearning.course.repository;

import com.elearning.course.entity.Course;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {

    Page<Course> findByPublishedTrue(Pageable pageable);

    Page<Course> findByTitleContainingIgnoreCaseAndPublishedTrue(String title, Pageable pageable);

    Page<Course> findByCategoryIdAndPublishedTrue(Long categoryId, Pageable pageable);

    List<Course> findByInstructorId(Long instructorId);

    long countByInstructorId(Long instructorId);
}

package com.elearning.course.repository;

import com.elearning.course.entity.Progress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProgressRepository extends JpaRepository<Progress, Long> {
    List<Progress> findByStudentIdAndCourseId(Long studentId, Long courseId);
    Optional<Progress> findByStudentIdAndModuleId(Long studentId, Long moduleId);
    boolean existsByStudentIdAndModuleId(Long studentId, Long moduleId);
    long countByStudentIdAndCourseId(Long studentId, Long courseId);
    List<Progress> findByStudentId(Long studentId);
}

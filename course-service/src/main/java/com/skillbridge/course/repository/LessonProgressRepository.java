package com.skillbridge.course.repository;

import com.skillbridge.course.entity.LessonProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {
    List<LessonProgress> findByStudentEmail(String studentEmail);
    Optional<LessonProgress> findByStudentEmailAndModuleId(String studentEmail, Long moduleId);
}

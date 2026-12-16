package com.skillbridge.course.repository;

import com.skillbridge.course.entity.QuizAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {
    List<QuizAttempt> findByStudentEmailOrderByAttemptedAtDesc(String studentEmail);
}

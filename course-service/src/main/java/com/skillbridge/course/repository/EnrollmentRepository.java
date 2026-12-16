package com.skillbridge.course.repository;

import com.skillbridge.course.entity.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    boolean existsByStudentEmailAndCourseId(String studentEmail, Long courseId);
    List<Enrollment> findByStudentEmail(String studentEmail);
    List<Enrollment> findByCourseIdOrderByEnrolledAtDesc(Long courseId);
}

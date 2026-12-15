package com.skillbridge.course.repository;

import com.skillbridge.course.entity.CourseModule;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ModuleRepository extends JpaRepository<CourseModule, Long> {
}

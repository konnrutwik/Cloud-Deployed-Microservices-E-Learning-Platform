package com.skillbridge.course.repository;

import com.skillbridge.course.entity.ModuleDoubt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ModuleDoubtRepository extends JpaRepository<ModuleDoubt, Long> {
    List<ModuleDoubt> findByModuleIdOrderByCreatedAtDesc(Long moduleId);
}
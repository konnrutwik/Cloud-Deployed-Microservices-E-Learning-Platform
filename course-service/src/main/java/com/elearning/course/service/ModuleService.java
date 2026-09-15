package com.elearning.course.service;

import com.elearning.course.dto.ModuleRequest;
import com.elearning.course.dto.ModuleResponse;

import java.util.List;

public interface ModuleService {
    ModuleResponse addModule(Long courseId, ModuleRequest request, Long instructorId, String role);
    ModuleResponse updateModule(Long courseId, Long moduleId, ModuleRequest request, Long instructorId, String role);
    void deleteModule(Long courseId, Long moduleId, Long instructorId, String role);
    List<ModuleResponse> getModulesByCourse(Long courseId, Long currentUserId);
}

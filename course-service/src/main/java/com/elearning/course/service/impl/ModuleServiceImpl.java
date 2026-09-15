package com.elearning.course.service.impl;

import com.elearning.course.dto.ModuleRequest;
import com.elearning.course.dto.ModuleResponse;
import com.elearning.course.entity.Course;
import com.elearning.course.entity.Module;
import com.elearning.course.exception.ResourceNotFoundException;
import com.elearning.course.exception.UnauthorizedActionException;
import com.elearning.course.repository.CourseRepository;
import com.elearning.course.repository.ModuleRepository;
import com.elearning.course.repository.ProgressRepository;
import com.elearning.course.service.ModuleService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ModuleServiceImpl implements ModuleService {

    private final ModuleRepository moduleRepository;
    private final CourseRepository courseRepository;
    private final ProgressRepository progressRepository;

    @Override
    @Transactional
    public ModuleResponse addModule(Long courseId, ModuleRequest request, Long instructorId, String role) {
        Course course = getCourseAndAssertOwnership(courseId, instructorId, role);

        Module module = Module.builder()
                .course(course)
                .title(request.getTitle())
                .content(request.getContent())
                .moduleOrder(request.getModuleOrder())
                .build();

        module = moduleRepository.save(module);
        return toResponse(module, false);
    }

    @Override
    @Transactional
    public ModuleResponse updateModule(Long courseId, Long moduleId, ModuleRequest request, Long instructorId, String role) {
        getCourseAndAssertOwnership(courseId, instructorId, role);

        Module module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found with id: " + moduleId));

        module.setTitle(request.getTitle());
        module.setContent(request.getContent());
        module.setModuleOrder(request.getModuleOrder());

        return toResponse(moduleRepository.save(module), false);
    }

    @Override
    @Transactional
    public void deleteModule(Long courseId, Long moduleId, Long instructorId, String role) {
        getCourseAndAssertOwnership(courseId, instructorId, role);
        Module module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found with id: " + moduleId));
        moduleRepository.delete(module);
    }

    @Override
    public List<ModuleResponse> getModulesByCourse(Long courseId, Long currentUserId) {
        List<Module> modules = moduleRepository.findByCourseIdOrderByModuleOrderAsc(courseId);
        return modules.stream()
                .map(m -> {
                    boolean completed = currentUserId != null
                            && progressRepository.existsByStudentIdAndModuleId(currentUserId, m.getId());
                    return toResponse(m, completed);
                })
                .collect(Collectors.toList());
    }

    private Course getCourseAndAssertOwnership(Long courseId, Long instructorId, String role) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));
        boolean isAdmin = "ADMIN".equals(role);
        boolean isOwner = course.getInstructorId().equals(instructorId);
        if (!isAdmin && !isOwner) {
            throw new UnauthorizedActionException("You are not allowed to manage modules for this course");
        }
        return course;
    }

    private ModuleResponse toResponse(Module module, boolean completed) {
        return ModuleResponse.builder()
                .id(module.getId())
                .courseId(module.getCourse().getId())
                .title(module.getTitle())
                .content(module.getContent())
                .moduleOrder(module.getModuleOrder())
                .completedByCurrentUser(completed)
                .build();
    }
}

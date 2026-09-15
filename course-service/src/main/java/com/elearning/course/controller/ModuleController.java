package com.elearning.course.controller;

import com.elearning.course.dto.ModuleRequest;
import com.elearning.course.dto.ModuleResponse;
import com.elearning.course.security.JwtUserPrincipal;
import com.elearning.course.service.ModuleService;
import com.elearning.course.util.AuthContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/courses/{courseId}/modules")
@RequiredArgsConstructor
@Tag(name = "Modules", description = "Course module management")
public class ModuleController {

    private final ModuleService moduleService;
    private final AuthContext authContext;

    @GetMapping
    @Operation(summary = "List modules for a course")
    public List<ModuleResponse> getModules(@PathVariable Long courseId, Authentication authentication) {
        Long userId = authentication != null ? authContext.getPrincipal(authentication).getUserId() : null;
        return moduleService.getModulesByCourse(courseId, userId);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('INSTRUCTOR','ADMIN')")
    @Operation(summary = "[Instructor/Admin] Add a module to a course")
    public ResponseEntity<ModuleResponse> addModule(@PathVariable Long courseId,
                                                      @Valid @RequestBody ModuleRequest request,
                                                      Authentication authentication) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        ModuleResponse response = moduleService.addModule(courseId, request, principal.getUserId(), principal.getRole());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{moduleId}")
    @PreAuthorize("hasAnyRole('INSTRUCTOR','ADMIN')")
    @Operation(summary = "[Instructor/Admin] Update a module")
    public ModuleResponse updateModule(@PathVariable Long courseId, @PathVariable Long moduleId,
                                        @Valid @RequestBody ModuleRequest request,
                                        Authentication authentication) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        return moduleService.updateModule(courseId, moduleId, request, principal.getUserId(), principal.getRole());
    }

    @DeleteMapping("/{moduleId}")
    @PreAuthorize("hasAnyRole('INSTRUCTOR','ADMIN')")
    @Operation(summary = "[Instructor/Admin] Delete a module")
    public ResponseEntity<Void> deleteModule(@PathVariable Long courseId, @PathVariable Long moduleId,
                                              Authentication authentication) {
        JwtUserPrincipal principal = authContext.getPrincipal(authentication);
        moduleService.deleteModule(courseId, moduleId, principal.getUserId(), principal.getRole());
        return ResponseEntity.noContent().build();
    }
}

package com.skillbridge.course.dto;

import com.skillbridge.course.entity.CourseStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreateCourseRequest(
    @NotBlank(message = "Course title is required")
    @Size(min = 3, max = 180)
    String title,

    @NotBlank(message = "Course description is required")
    @Size(min = 10, max = 2000)
    String description,

    @NotBlank(message = "Course level is required")
    @Size(max = 80)
    String level,

    CourseStatus status,
    List<ModuleInput> modules
) {
    public record ModuleInput(
        @NotBlank(message = "Module title is required")
        @Size(max = 160)
        String title,
        int orderIndex,
        @Size(max = 1000)
        String summary,
        @Size(max = 500)
        String videoUrl
    ) {}
}

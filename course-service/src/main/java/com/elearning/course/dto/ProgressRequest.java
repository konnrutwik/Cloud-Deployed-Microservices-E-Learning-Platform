package com.elearning.course.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProgressRequest {

    @NotNull(message = "Course id is required")
    private Long courseId;

    @NotNull(message = "Module id is required")
    private Long moduleId;
}

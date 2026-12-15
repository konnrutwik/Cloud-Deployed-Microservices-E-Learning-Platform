package com.skillbridge.course.dto;

import jakarta.validation.constraints.NotNull;

public record EnrollRequest(
    @NotNull(message = "courseId is required")
    Long courseId
) {}

package com.skillbridge.course.dto;

import com.skillbridge.course.entity.CourseStatus;
import java.time.Instant;
import java.util.List;

public record CourseResponse(
    Long id,
    String title,
    String description,
    String level,
    CourseStatus status,
    String createdByEmail,
    List<ModuleItem> modules,
    Instant createdAt
) {
    public record ModuleItem(
        Long id,
        String title,
        int orderIndex,
        String summary,
        String videoUrl
    ) {}
}

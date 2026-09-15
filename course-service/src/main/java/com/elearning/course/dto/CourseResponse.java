package com.elearning.course.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CourseResponse {
    private Long id;
    private String title;
    private String description;
    private Long instructorId;
    private String instructorName;
    private Long categoryId;
    private String categoryName;
    private BigDecimal price;
    private String thumbnailUrl;
    private boolean published;
    private int moduleCount;
    private long enrollmentCount;
    private List<ModuleResponse> modules;
    private LocalDateTime createdAt;
}

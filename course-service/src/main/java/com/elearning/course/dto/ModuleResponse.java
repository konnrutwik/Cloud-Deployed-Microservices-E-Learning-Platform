package com.elearning.course.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ModuleResponse {
    private Long id;
    private Long courseId;
    private String title;
    private String content;
    private Integer moduleOrder;
    private boolean completedByCurrentUser;
}

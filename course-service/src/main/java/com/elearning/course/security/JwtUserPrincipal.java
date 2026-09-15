package com.elearning.course.security;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class JwtUserPrincipal {
    private Long userId;
    private String email;
    private String role;
}

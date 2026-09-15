package com.elearning.course.util;

import com.elearning.course.security.JwtUserPrincipal;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Small helper to extract the authenticated user's id/role/email
 * from the Spring Security context populated by JwtAuthenticationFilter.
 */
@Component
public class AuthContext {

    public JwtUserPrincipal getPrincipal(Authentication authentication) {
        return (JwtUserPrincipal) authentication.getPrincipal();
    }
}

package com.skillbridge.auth.dto;

import java.time.Instant;
import java.util.List;

public record UserResponse(
    Long id,
    String fullName,
    String email,
    boolean active,
    List<String> roles,
    String phone,
    String bio,
    Instant createdAt
) {
}
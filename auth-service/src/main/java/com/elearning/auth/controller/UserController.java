package com.elearning.auth.controller;

import com.elearning.auth.dto.UpdateProfileRequest;
import com.elearning.auth.dto.UserResponse;
import com.elearning.auth.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Users", description = "User profile and administration endpoints")
public class UserController {

    private final UserService userService;

    @GetMapping("/auth/profile")
    @Operation(summary = "Get the authenticated user's profile")
    public UserResponse getProfile(Authentication authentication) {
        return userService.getProfile(authentication.getName());
    }

    @PutMapping("/auth/profile")
    @Operation(summary = "Update the authenticated user's profile")
    public UserResponse updateProfile(Authentication authentication, @Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(authentication.getName(), request);
    }

    @GetMapping("/auth/internal/users/{id}")
    @Operation(summary = "[Internal] Fetch a user by id - used by other microservices via Feign")
    public UserResponse getUserById(@PathVariable Long id) {
        return userService.getUserById(id);
    }

    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "[Admin] List all users on the platform")
    public List<UserResponse> getAllUsers() {
        return userService.getAllUsers();
    }
}

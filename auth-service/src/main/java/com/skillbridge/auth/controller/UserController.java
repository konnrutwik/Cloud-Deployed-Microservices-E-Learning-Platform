package com.skillbridge.auth.controller;

import com.skillbridge.auth.dto.RegisterRequest;
import com.skillbridge.auth.dto.UserResponse;
import com.skillbridge.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final AuthService authService;

    public UserController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(Authentication authentication) {
        return ResponseEntity.ok(authService.getCurrentUser(authentication.getName()));
    }

    @PatchMapping("/me")
    public ResponseEntity<UserResponse> updateCurrentUser(
        @RequestBody Map<String, String> payload,
        Authentication authentication
    ) {
        return ResponseEntity.ok(
            authService.updateCurrentUserProfile(
                authentication.getName(),
                payload.get("fullName"),
                payload.get("phone"),
                payload.get("bio")
            )
        );
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'REVIEWER')")
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        return ResponseEntity.ok(authService.getAllUsers());
    }

    @PostMapping("/reviewers")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> createReviewer(@Valid @RequestBody RegisterRequest request) {
        UserResponse created = authService.createReviewer(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> updateUserRole(
        @PathVariable Long id,
        @RequestBody Map<String, String> payload
    ) {
        return ResponseEntity.ok(authService.updateUserRole(id, payload.getOrDefault("role", "STUDENT")));
    }

    @PatchMapping("/{id}/toggle-active")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> toggleUserActive(@PathVariable Long id) {
        return ResponseEntity.ok(authService.toggleUserActive(id));
    }
}

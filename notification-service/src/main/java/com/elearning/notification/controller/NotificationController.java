package com.elearning.notification.controller;

import com.elearning.notification.dto.NotificationRequest;
import com.elearning.notification.dto.NotificationResponse;
import com.elearning.notification.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Enrollment and completion email notifications")
public class NotificationController {

    private final NotificationService notificationService;

    @PostMapping
    @Operation(summary = "Create and send a notification (called internally by course-service)")
    public ResponseEntity<NotificationResponse> create(@Valid @RequestBody NotificationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(notificationService.createAndSend(request));
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "List notifications sent to a specific user")
    public List<NotificationResponse> getForUser(@PathVariable Long userId) {
        return notificationService.getNotificationsForUser(userId);
    }
}

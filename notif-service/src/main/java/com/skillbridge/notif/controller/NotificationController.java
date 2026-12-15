package com.skillbridge.notif.controller;

import com.skillbridge.notif.dto.CreateNotificationRequest;
import com.skillbridge.notif.dto.NotificationResponse;
import com.skillbridge.notif.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @PostMapping
    public ResponseEntity<NotificationResponse> create(
        @Valid @RequestBody CreateNotificationRequest request,
        Authentication authentication
    ) {
        NotificationResponse created = notificationService.createNotification(request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/me")
    public ResponseEntity<List<NotificationResponse>> myNotifications(Authentication authentication) {
        return ResponseEntity.ok(notificationService.getMyNotifications(authentication.getName()));
    }
}
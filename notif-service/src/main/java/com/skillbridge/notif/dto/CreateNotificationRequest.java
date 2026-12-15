package com.skillbridge.notif.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateNotificationRequest(
    @Email(message = "Valid recipient email is required")
    String recipientEmail,

    @NotBlank(message = "Title is required")
    @Size(max = 160)
    String title,

    @NotBlank(message = "Message is required")
    @Size(max = 1000)
    String message
) {}
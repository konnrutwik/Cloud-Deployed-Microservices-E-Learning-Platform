package com.skillbridge.notif.dto;

import java.time.Instant;

public record NotificationResponse(
    Long id,
    String recipientEmail,
    String title,
    String message,
    boolean readFlag,
    Instant createdAt
) {}
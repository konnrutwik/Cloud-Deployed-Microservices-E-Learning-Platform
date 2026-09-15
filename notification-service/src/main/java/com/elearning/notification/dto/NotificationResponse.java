package com.elearning.notification.dto;

import com.elearning.notification.entity.NotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {
    private Long id;
    private Long userId;
    private String recipientEmail;
    private NotificationType type;
    private String subject;
    private String message;
    private boolean sent;
    private LocalDateTime createdAt;
}

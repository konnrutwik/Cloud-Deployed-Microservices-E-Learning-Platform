package com.elearning.notification.dto;

import com.elearning.notification.entity.NotificationType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NotificationRequest {

    @NotNull(message = "userId is required")
    private Long userId;

    @NotBlank(message = "recipientEmail is required")
    @Email(message = "recipientEmail must be valid")
    private String recipientEmail;

    @NotNull(message = "type is required")
    private NotificationType type;

    @NotBlank(message = "studentName is required")
    private String studentName;

    @NotBlank(message = "courseTitle is required")
    private String courseTitle;
}

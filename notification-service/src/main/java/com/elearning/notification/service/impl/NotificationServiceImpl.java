package com.elearning.notification.service.impl;

import com.elearning.notification.dto.NotificationRequest;
import com.elearning.notification.dto.NotificationResponse;
import com.elearning.notification.entity.Notification;
import com.elearning.notification.entity.NotificationType;
import com.elearning.notification.repository.NotificationRepository;
import com.elearning.notification.service.EmailService;
import com.elearning.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final EmailService emailService;

    @Override
    @Transactional
    public NotificationResponse createAndSend(NotificationRequest request) {
        String subject = buildSubject(request.getType(), request.getCourseTitle());
        String message = buildMessage(request.getType(), request.getStudentName(), request.getCourseTitle());

        emailService.sendEmail(request.getRecipientEmail(), subject, message);

        Notification notification = Notification.builder()
                .userId(request.getUserId())
                .recipientEmail(request.getRecipientEmail())
                .type(request.getType())
                .subject(subject)
                .message(message)
                .sent(true)
                .build();

        notification = notificationRepository.save(notification);
        return toResponse(notification);
    }

    @Override
    public List<NotificationResponse> getNotificationsForUser(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private String buildSubject(NotificationType type, String courseTitle) {
        return type == NotificationType.ENROLLMENT
                ? "You're enrolled in " + courseTitle
                : "Congratulations on completing " + courseTitle;
    }

    private String buildMessage(NotificationType type, String studentName, String courseTitle) {
        if (type == NotificationType.ENROLLMENT) {
            return "<p>Hi " + studentName + ",</p>"
                    + "<p>You have successfully enrolled in <strong>" + courseTitle + "</strong>. "
                    + "You can start learning right away from your dashboard.</p>"
                    + "<p>Happy learning!<br/>The E-Learning Platform Team</p>";
        }
        return "<p>Hi " + studentName + ",</p>"
                + "<p>Congratulations! You have completed 100% of <strong>" + courseTitle + "</strong>. "
                + "Great job on finishing the course.</p>"
                + "<p>Keep up the great work!<br/>The E-Learning Platform Team</p>";
    }

    private NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId())
                .userId(n.getUserId())
                .recipientEmail(n.getRecipientEmail())
                .type(n.getType())
                .subject(n.getSubject())
                .message(n.getMessage())
                .sent(n.isSent())
                .createdAt(n.getCreatedAt())
                .build();
    }
}

package com.skillbridge.notif.service;

import com.skillbridge.notif.dto.CreateNotificationRequest;
import com.skillbridge.notif.dto.NotificationResponse;
import com.skillbridge.notif.entity.Notification;
import com.skillbridge.notif.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public NotificationResponse createNotification(CreateNotificationRequest request, String callerEmail) {
        String target = (request.recipientEmail() != null && !request.recipientEmail().isBlank())
            ? request.recipientEmail().toLowerCase().trim()
            : callerEmail.toLowerCase().trim();

        Notification n = new Notification();
        n.setRecipientEmail(target);
        n.setTitle(request.title().trim());
        n.setMessage(request.message().trim());

        Notification saved = notificationRepository.save(n);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getMyNotifications(String email) {
        return notificationRepository.findByRecipientEmailOrderByCreatedAtDesc(email.toLowerCase().trim()).stream()
            .map(this::toResponse)
            .toList();
    }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(
            n.getId(),
            n.getRecipientEmail(),
            n.getTitle(),
            n.getMessage(),
            n.isReadFlag(),
            n.getCreatedAt()
        );
    }
}
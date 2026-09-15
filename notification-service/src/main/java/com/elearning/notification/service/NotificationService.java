package com.elearning.notification.service;

import com.elearning.notification.dto.NotificationRequest;
import com.elearning.notification.dto.NotificationResponse;

import java.util.List;

public interface NotificationService {
    NotificationResponse createAndSend(NotificationRequest request);
    List<NotificationResponse> getNotificationsForUser(Long userId);
}

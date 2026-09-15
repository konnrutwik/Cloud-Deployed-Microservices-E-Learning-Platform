package com.elearning.course.service.impl;

import com.elearning.course.service.NotificationClient;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;

/**
 * Calls the notification-service over REST to trigger enrollment / completion
 * emails. Implemented with RestClient (rather than Feign) to demonstrate both
 * synchronous inter-service communication styles used in this platform.
 * Failures are logged but never block the primary course/enrollment flow.
 */
@Slf4j
@Service
public class NotificationClientImpl implements NotificationClient {

    private final RestClient restClient;

    public NotificationClientImpl(@Value("${services.notification-service.url}") String notificationServiceUrl) {
        this.restClient = RestClient.builder().baseUrl(notificationServiceUrl).build();
    }

    @Override
    public void sendEnrollmentNotification(Long userId, String email, String studentName, String courseTitle) {
        send("ENROLLMENT", userId, email, studentName, courseTitle);
    }

    @Override
    public void sendCompletionNotification(Long userId, String email, String studentName, String courseTitle) {
        send("COMPLETION", userId, email, studentName, courseTitle);
    }

    private void send(String type, Long userId, String email, String studentName, String courseTitle) {
        try {
            restClient.post()
                    .uri("/api/notifications")
                    .body(Map.of(
                            "userId", userId,
                            "recipientEmail", email,
                            "type", type,
                            "studentName", studentName,
                            "courseTitle", courseTitle
                    ))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.warn("Failed to send {} notification for user {}: {}", type, userId, e.getMessage());
        }
    }
}

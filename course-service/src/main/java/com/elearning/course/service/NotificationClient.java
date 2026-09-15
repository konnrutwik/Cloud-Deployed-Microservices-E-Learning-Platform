package com.elearning.course.service;

public interface NotificationClient {
    void sendEnrollmentNotification(Long userId, String email, String studentName, String courseTitle);
    void sendCompletionNotification(Long userId, String email, String studentName, String courseTitle);
}

package com.elearning.notification;

import com.elearning.notification.dto.NotificationRequest;
import com.elearning.notification.dto.NotificationResponse;
import com.elearning.notification.entity.Notification;
import com.elearning.notification.entity.NotificationType;
import com.elearning.notification.repository.NotificationRepository;
import com.elearning.notification.service.EmailService;
import com.elearning.notification.service.impl.NotificationServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceImplTest {

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private EmailService emailService;

    private NotificationServiceImpl notificationService;

    @BeforeEach
    void setUp() {
        notificationService = new NotificationServiceImpl(notificationRepository, emailService);
    }

    @Test
    void createAndSend_shouldSendEmailAndPersistNotification_forEnrollment() {
        NotificationRequest request = new NotificationRequest(1L, "sam@test.com", NotificationType.ENROLLMENT, "Sam Student", "Java Spring Boot Masterclass");

        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> {
            Notification n = inv.getArgument(0);
            n.setId(100L);
            return n;
        });

        NotificationResponse response = notificationService.createAndSend(request);

        assertTrue(response.isSent());
        assertEquals(NotificationType.ENROLLMENT, response.getType());
        verify(emailService, org.mockito.Mockito.times(1)).sendEmail(anyString(), anyString(), anyString());
    }
}

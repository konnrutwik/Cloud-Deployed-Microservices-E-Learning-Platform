package com.skillbridge.course.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Component
public class NotificationClient {

    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(3))
        .build();

    @Value("${notif.service.url:http://notif-service:8083}")
    private String notifServiceUrl;

    public void sendNotification(String bearerHeader, String recipientEmail, String title, String message) {
        try {
            String safeTitle = title.replace("\"", "\\\"");
            String safeMsg = message.replace("\"", "\\\"");
            String json = String.format(
                "{\"recipientEmail\":\"%s\",\"title\":\"%s\",\"message\":\"%s\"}",
                recipientEmail, safeTitle, safeMsg
            );

            HttpRequest.Builder reqBuilder = HttpRequest.newBuilder()
                .uri(URI.create(notifServiceUrl + "/api/notifications"))
                .timeout(Duration.ofSeconds(4))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json));

            if (bearerHeader != null && !bearerHeader.isBlank()) {
                reqBuilder.header("Authorization", bearerHeader);
            }

            httpClient.sendAsync(reqBuilder.build(), HttpResponse.BodyHandlers.discarding());
        } catch (Exception ignored) {
            // Non-blocking best-effort event notification
        }
    }
}

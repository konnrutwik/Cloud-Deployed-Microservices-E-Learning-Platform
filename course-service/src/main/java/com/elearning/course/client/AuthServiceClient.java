package com.elearning.course.client;

import com.elearning.course.dto.UserSummary;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

@FeignClient(name = "auth-service", url = "${services.auth-service.url}")
public interface AuthServiceClient {

    @GetMapping("/api/auth/internal/users/{id}")
    UserSummary getUserById(@PathVariable("id") Long id, @RequestHeader("Authorization") String authorization);
}

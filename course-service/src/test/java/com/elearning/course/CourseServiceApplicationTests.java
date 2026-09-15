package com.elearning.course;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(properties = {
        "services.auth-service.url=http://localhost:8081",
        "services.notification-service.url=http://localhost:8083"
})
class CourseServiceApplicationTests {

    @Test
    void contextLoads() {
        // Verifies the Spring application context starts successfully
    }
}

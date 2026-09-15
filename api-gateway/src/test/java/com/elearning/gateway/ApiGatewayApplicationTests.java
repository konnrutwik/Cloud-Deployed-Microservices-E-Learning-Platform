package com.elearning.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "AUTH_SERVICE_URL=http://localhost:8081",
        "COURSE_SERVICE_URL=http://localhost:8082",
        "NOTIFICATION_SERVICE_URL=http://localhost:8083"
})
class ApiGatewayApplicationTests {

    @Test
    void contextLoads() {
        // Verifies the Spring Cloud Gateway application context starts successfully
    }
}

package com.elearning.course;

import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.function.Supplier;

import static org.assertj.core.api.Assertions.assertThat;

class CircuitBreakerTest {

    private CircuitBreaker circuitBreaker;

    @BeforeEach
    void setUp() {
        CircuitBreakerConfig config = CircuitBreakerConfig.custom()
                .slidingWindowSize(10)
                .minimumNumberOfCalls(5)
                .failureRateThreshold(50)
                .waitDurationInOpenState(Duration.ofSeconds(10))
                .permittedNumberOfCallsInHalfOpenState(3)
                .build();

        circuitBreaker = CircuitBreakerRegistry.of(config).circuitBreaker("authService");
    }

    @Test
    void circuitBreaker_opens_after_repeated_failures() {
        Supplier<String> failingCall = CircuitBreaker.decorateSupplier(circuitBreaker, () -> {
            throw new RuntimeException("auth-service unreachable");
        });

        // Fire enough failing calls to cross the minimum-calls + failure-rate threshold
        for (int i = 0; i < 6; i++) {
            try {
                failingCall.get();
            } catch (Exception ignored) {
                // expected — we're deliberately forcing failures
            }
        }

        assertThat(circuitBreaker.getState()).isEqualTo(CircuitBreaker.State.OPEN);
    }

    @Test
    void circuitBreaker_stays_closed_when_calls_succeed() {
        Supplier<String> successfulCall = CircuitBreaker.decorateSupplier(circuitBreaker, () -> "ok");

        for (int i = 0; i < 6; i++) {
            successfulCall.get();
        }

        assertThat(circuitBreaker.getState()).isEqualTo(CircuitBreaker.State.CLOSED);
    }
}
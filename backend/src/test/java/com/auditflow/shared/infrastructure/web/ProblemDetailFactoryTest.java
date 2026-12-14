package com.auditflow.shared.infrastructure.web;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;

import java.net.URI;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class ProblemDetailFactoryTest {

    @Test
    void buildsRfc7807ProblemDetailWithDeterministicTimestampAndExtraProperties() {
        Instant fixedInstant = Instant.parse("2026-04-10T12:00:00Z");
        ProblemDetailFactory factory = new ProblemDetailFactory(Clock.fixed(fixedInstant, ZoneOffset.UTC));

        ProblemDetail problem = factory.create(
                HttpStatus.TOO_MANY_REQUESTS,
                "rate-limit-exceeded",
                "Demasiadas solicitudes",
                "Límite superado.",
                "RATE_LIMIT_EXCEEDED",
                "/api/v1/auth/login",
                Map.of("retryAfterSeconds", 42L)
        );

        assertThat(problem.getStatus()).isEqualTo(429);
        assertThat(problem.getType()).isEqualTo(URI.create("https://auditflow.local/errors/rate-limit-exceeded"));
        assertThat(problem.getTitle()).isEqualTo("Demasiadas solicitudes");
        assertThat(problem.getDetail()).isEqualTo("Límite superado.");
        assertThat(problem.getInstance()).isEqualTo(URI.create("/api/v1/auth/login"));
        assertThat(problem.getProperties())
                .containsEntry("code", "RATE_LIMIT_EXCEEDED")
                .containsEntry("retryAfterSeconds", 42L)
                .containsEntry("timestamp", fixedInstant);
    }
}

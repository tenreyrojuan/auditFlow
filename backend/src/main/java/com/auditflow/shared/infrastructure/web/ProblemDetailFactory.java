package com.auditflow.shared.infrastructure.web;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.Objects;

/**
 * Factory centralizing RFC 7807 ProblemDetail construction for REST handlers and HTTP security filters.
 */
@Component
public class ProblemDetailFactory {

    public static final String ERROR_TYPE_BASE = "https://auditflow.local/errors/";

    private final Clock clock;

    public ProblemDetailFactory() {
        this(Clock.systemUTC());
    }

    public ProblemDetailFactory(Clock clock) {
        this.clock = Objects.requireNonNull(clock, "Clock is required.");
    }

    public ProblemDetail create(
            HttpStatus status,
            String typeSlug,
            String title,
            String detail,
            String code
    ) {
        return create(status, typeSlug, title, detail, code, null, Map.of());
    }

    public ProblemDetail create(
            HttpStatus status,
            String typeSlug,
            String title,
            String detail,
            String code,
            String instanceUri,
            Map<String, Object> extraProperties
    ) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setType(URI.create(ERROR_TYPE_BASE + typeSlug));
        problem.setTitle(title);
        if (instanceUri != null && !instanceUri.isBlank()) {
            problem.setInstance(URI.create(instanceUri));
        }
        problem.setProperty("code", code);
        if (extraProperties != null) {
            extraProperties.forEach(problem::setProperty);
        }
        problem.setProperty("timestamp", Instant.now(clock));
        return problem;
    }
}

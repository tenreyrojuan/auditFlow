package com.auditflow.shared.infrastructure.security;

import com.auditflow.shared.infrastructure.web.ProblemDetailFactory;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;

/**
 * In-memory Token Bucket rate limiting filter for /api/** endpoints backed by Bucket4j
 * and a bounded LRU Caffeine cache.
 */
@Component
public class RateLimitingFilter extends OncePerRequestFilter {

    private static final long MAX_BUCKETS = 20_000L;
    private static final Duration BUCKET_TTL = Duration.ofMinutes(5);
    private static final Duration REFILL_PERIOD = Duration.ofMinutes(1);
    private static final long NANOS_PER_SECOND = 1_000_000_000L;

    private final RateLimitProperties properties;
    private final RateLimitPolicyResolver policyResolver;
    private final ProblemDetailFactory problemDetailFactory;
    private final ObjectMapper objectMapper;
    private final Cache<String, Bucket> cache;

    public RateLimitingFilter(
            RateLimitProperties properties,
            RateLimitPolicyResolver policyResolver,
            ProblemDetailFactory problemDetailFactory,
            ObjectMapper objectMapper
    ) {
        this.properties = properties;
        this.policyResolver = policyResolver;
        this.problemDetailFactory = problemDetailFactory;
        this.objectMapper = objectMapper;
        this.cache = Caffeine.newBuilder()
                .maximumSize(MAX_BUCKETS)
                .expireAfterAccess(BUCKET_TTL)
                .build();
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (!properties.enabled()) {
            return true;
        }
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }
        String path = normalizePath(request);
        return !path.startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String path = normalizePath(request);
        RateLimitPolicy policy = policyResolver.resolve(request.getMethod(), path);
        String clientKey = resolveClientKey(request);
        String bucketKey = policy.category() + ":" + clientKey;

        Bucket bucket = cache.get(bucketKey, key -> createBucket(policy.limitPerMinute()));
        ConsumptionProbe probe = bucket.tryConsumeAndReturnRemaining(1);

        if (!probe.isConsumed()) {
            long nanosToWait = probe.getNanosToWaitForRefill();
            long retryAfterSeconds = Math.max(1L, (nanosToWait + NANOS_PER_SECOND - 1L) / NANOS_PER_SECOND);
            writeTooManyRequestsResponse(request, response, retryAfterSeconds);
            return;
        }

        filterChain.doFilter(request, response);
    }

    /**
     * Clears all cached rate-limit buckets (intended for deterministic test isolation).
     */
    public void clear() {
        cache.invalidateAll();
    }

    private Bucket createBucket(int limitPerMinute) {
        Bandwidth limit = Bandwidth.builder()
                .capacity(limitPerMinute)
                .refillGreedy(limitPerMinute, REFILL_PERIOD)
                .build();
        return Bucket.builder()
                .addLimit(limit)
                .build();
    }

    private String normalizePath(HttpServletRequest request) {
        String uri = request.getRequestURI();
        if (uri == null) {
            return "";
        }
        String contextPath = request.getContextPath();
        if (contextPath != null && !contextPath.isEmpty() && uri.startsWith(contextPath)) {
            return uri.substring(contextPath.length());
        }
        return uri;
    }

    private String resolveClientKey(HttpServletRequest request) {
        String remoteAddr = request.getRemoteAddr();
        return (remoteAddr == null || remoteAddr.isBlank()) ? "unknown" : remoteAddr.trim();
    }

    private void writeTooManyRequestsResponse(
            HttpServletRequest request,
            HttpServletResponse response,
            long retryAfterSeconds
    ) throws IOException {
        ProblemDetail problem = problemDetailFactory.create(
                HttpStatus.TOO_MANY_REQUESTS,
                "rate-limit-exceeded",
                "Demasiadas solicitudes",
                "Se superó el límite de solicitudes permitidas. Intente nuevamente más tarde.",
                "RATE_LIMIT_EXCEEDED",
                request.getRequestURI(),
                Map.of("retryAfterSeconds", retryAfterSeconds)
        );

        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfterSeconds));
        objectMapper.writeValue(response.getWriter(), problem);
    }
}

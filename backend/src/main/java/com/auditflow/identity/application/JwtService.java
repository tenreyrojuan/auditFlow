package com.auditflow.identity.application;

import com.auditflow.identity.domain.UserRole;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

/**
 * Minimal stateless JWT issuance and validation service using JJWT (HS256).
 */
@Service
public class JwtService {

    private static final String CLAIM_USER_ID = "uid";
    private static final String CLAIM_TENANT_ID = "tid";
    private static final String CLAIM_ROLE = "role";

    private final JwtProperties properties;
    private final SecretKey signingKey;

    public JwtService(JwtProperties properties) {
        this.properties = properties;
        byte[] secretBytes = properties.secret().getBytes(StandardCharsets.UTF_8);
        if (secretBytes.length < JwtProperties.MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "JWT secret must be at least " + JwtProperties.MIN_SECRET_BYTES + " bytes (256 bits)."
            );
        }
        this.signingKey = Keys.hmacShaKeyFor(secretBytes);
    }

    public String generateToken(AuthenticatedUser user) {
        Instant now = Instant.now();
        Instant expiry = now.plusMillis(properties.expirationMs());

        return Jwts.builder()
                .issuer(properties.issuer())
                .subject(user.email())
                .claim(CLAIM_USER_ID, user.userId())
                .claim(CLAIM_TENANT_ID, user.tenantId())
                .claim(CLAIM_ROLE, user.role().name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(signingKey)
                .compact();
    }

    public long getExpirationSeconds() {
        return properties.expirationMs() / 1000L;
    }

    public Optional<AuthenticatedUser> parseAndValidate(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .requireIssuer(properties.issuer())
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            Long userId = claims.get(CLAIM_USER_ID, Long.class);
            String tenantId = claims.get(CLAIM_TENANT_ID, String.class);
            String roleName = claims.get(CLAIM_ROLE, String.class);
            String email = claims.getSubject();

            if (userId == null || tenantId == null || roleName == null || email == null) {
                return Optional.empty();
            }

            return Optional.of(new AuthenticatedUser(
                    userId,
                    tenantId,
                    email,
                    UserRole.valueOf(roleName)
            ));
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }
}

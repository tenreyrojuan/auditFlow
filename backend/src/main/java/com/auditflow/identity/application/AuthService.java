package com.auditflow.identity.application;

import com.auditflow.identity.domain.User;
import com.auditflow.identity.infrastructure.persistence.JpaUserRepository;
import com.auditflow.shared.domain.DomainException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

/**
 * Application service handling stateless credential verification and JWT issuance.
 */
@Service
public class AuthService {

    private static final String TOKEN_TYPE_BEARER = "Bearer";

    private final JpaUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            JpaUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmailAndDeletedAtIsNull(normalizedEmail)
                .filter(User::isActive)
                .orElseThrow(this::invalidCredentialsException);

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw invalidCredentialsException();
        }

        AuthenticatedUser principal = new AuthenticatedUser(
                user.getId(),
                user.getTenantId(),
                user.getEmail(),
                user.getRole()
        );

        String accessToken = jwtService.generateToken(principal);
        return new LoginResponse(
                accessToken,
                TOKEN_TYPE_BEARER,
                jwtService.getExpirationSeconds(),
                user.getRole()
        );
    }

    private DomainException invalidCredentialsException() {
        return new DomainException(
                "INVALID_CREDENTIALS",
                "Credenciales inválidas o usuario inactivo.",
                HttpStatus.UNAUTHORIZED
        );
    }
}

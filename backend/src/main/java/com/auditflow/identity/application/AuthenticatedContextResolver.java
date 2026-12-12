package com.auditflow.identity.application;

import com.auditflow.identity.domain.User;
import com.auditflow.identity.infrastructure.persistence.JpaUserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import java.util.Locale;

/**
 * Derives and validates operational security context (tenantId, userId, role) strictly from the
 * authenticated principal, rejecting any client-supplied context tampering with 403 Forbidden.
 */
@Service
public class AuthenticatedContextResolver {

    private final JpaUserRepository userRepository;

    public AuthenticatedContextResolver(JpaUserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public AuthenticatedUser requireCurrentUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("Usuario no autenticado.");
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof AuthenticatedUser authenticatedUser) {
            return authenticatedUser;
        }

        if (principal instanceof UserDetails userDetails) {
            String normalizedEmail = userDetails.getUsername().trim().toLowerCase(Locale.ROOT);
            return userRepository.findByEmailAndDeletedAtIsNull(normalizedEmail)
                    .filter(User::isActive)
                    .map(user -> new AuthenticatedUser(
                            user.getId(),
                            user.getTenantId(),
                            user.getEmail(),
                            user.getRole()
                    ))
                    .orElseThrow(() -> new AccessDeniedException("Usuario autenticado no válido o inactivo."));
        }

        throw new AccessDeniedException("Principal de autenticación no soportado.");
    }

    public String resolveTenantId(String requestedTenantId, AuthenticatedUser currentUser) {
        if (currentUser == null || currentUser.tenantId() == null || currentUser.tenantId().isBlank()) {
            throw new AccessDeniedException("Contexto de tenant no disponible en el token.");
        }
        if (requestedTenantId != null
                && !requestedTenantId.isBlank()
                && !requestedTenantId.trim().equals(currentUser.tenantId())) {
            throw new AccessDeniedException("No tiene permisos para operar sobre otro tenant.");
        }
        return currentUser.tenantId();
    }

    public Long resolveUserId(Long requestedUserId, AuthenticatedUser currentUser) {
        if (currentUser == null || currentUser.userId() == null) {
            throw new AccessDeniedException("Contexto de usuario no disponible en el token.");
        }
        if (requestedUserId != null && !requestedUserId.equals(currentUser.userId())) {
            throw new AccessDeniedException("No tiene permisos para operar en nombre de otro usuario.");
        }
        return currentUser.userId();
    }
}

package com.auditflow.identity.infrastructure.security;

import com.auditflow.identity.application.AuthenticatedUser;
import com.auditflow.identity.application.JwtService;
import com.auditflow.identity.domain.User;
import com.auditflow.identity.infrastructure.persistence.JpaUserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

/**
 * Extracts and validates JWT tokens from the Authorization: Bearer header,
 * and re-verifies that the backing user account is still active and matches its tenant.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;
    private final JpaUserRepository userRepository;

    public JwtAuthenticationFilter(JwtService jwtService, JpaUserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);

        if (header != null && header.startsWith(BEARER_PREFIX)
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            String token = header.substring(BEARER_PREFIX.length()).trim();
            jwtService.parseAndValidate(token)
                    .flatMap(this::resolveActiveUser)
                    .ifPresent(user -> authenticate(user, request));
        }

        filterChain.doFilter(request, response);
    }

    private Optional<AuthenticatedUser> resolveActiveUser(AuthenticatedUser tokenUser) {
        return userRepository.findByIdAndDeletedAtIsNull(tokenUser.userId())
                .filter(User::isActive)
                .filter(dbUser -> dbUser.getTenantId().equals(tokenUser.tenantId()))
                .map(dbUser -> new AuthenticatedUser(
                        dbUser.getId(),
                        dbUser.getTenantId(),
                        dbUser.getEmail(),
                        dbUser.getRole()
                ));
    }

    private void authenticate(AuthenticatedUser user, HttpServletRequest request) {
        var authorities = List.of(new SimpleGrantedAuthority(user.role().asAuthority()));
        var authentication = new UsernamePasswordAuthenticationToken(user, null, authorities);
        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}

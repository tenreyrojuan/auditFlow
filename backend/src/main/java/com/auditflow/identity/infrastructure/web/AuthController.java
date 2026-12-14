package com.auditflow.identity.infrastructure.web;

import com.auditflow.identity.application.AuthService;
import com.auditflow.identity.application.AuthenticatedContextResolver;
import com.auditflow.identity.application.AuthenticatedUser;
import com.auditflow.identity.application.ChangePasswordRequest;
import com.auditflow.identity.application.LoginRequest;
import com.auditflow.identity.application.LoginResponse;
import com.auditflow.identity.application.UserManagementService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Stateless JWT authentication, current-user profile, and self-service password rotation endpoints.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final UserManagementService userManagementService;
    private final AuthenticatedContextResolver contextResolver;

    public AuthController(
            AuthService authService,
            UserManagementService userManagementService,
            AuthenticatedContextResolver contextResolver
    ) {
        this.authService = authService;
        this.userManagementService = userManagementService;
        this.contextResolver = contextResolver;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public AuthenticatedUser me(Authentication authentication) {
        return contextResolver.requireCurrentUser(authentication);
    }

    @PatchMapping("/password")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication authentication
    ) {
        AuthenticatedUser currentUser = contextResolver.requireCurrentUser(authentication);
        userManagementService.changeOwnPassword(request, currentUser);
        return ResponseEntity.noContent().build();
    }
}

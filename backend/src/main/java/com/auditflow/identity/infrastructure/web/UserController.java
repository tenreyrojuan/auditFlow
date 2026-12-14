package com.auditflow.identity.infrastructure.web;

import com.auditflow.identity.application.AuthenticatedContextResolver;
import com.auditflow.identity.application.AuthenticatedUser;
import com.auditflow.identity.application.CreateUserRequest;
import com.auditflow.identity.application.UpdateUserRoleRequest;
import com.auditflow.identity.application.UpdateUserStatusRequest;
import com.auditflow.identity.application.UserManagementService;
import com.auditflow.identity.application.UserResponse;
import com.auditflow.shared.domain.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Administrative user management endpoints (ADMIN role only, strictly scoped to actor tenant).
 */
@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserManagementService userManagementService;
    private final AuthenticatedContextResolver contextResolver;

    public UserController(
            UserManagementService userManagementService,
            AuthenticatedContextResolver contextResolver
    ) {
        this.userManagementService = userManagementService;
        this.contextResolver = contextResolver;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PageResponse<UserResponse>> listUsers(
            @RequestParam(required = false) String tenantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication
    ) {
        AuthenticatedUser actor = contextResolver.requireCurrentUser(authentication);
        String effectiveTenantId = contextResolver.resolveTenantId(tenantId, actor);
        return ResponseEntity.ok(userManagementService.listUsers(effectiveTenantId, page, size));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> createUser(
            @Valid @RequestBody CreateUserRequest request,
            Authentication authentication
    ) {
        AuthenticatedUser actor = contextResolver.requireCurrentUser(authentication);
        UserResponse created = userManagementService.createUser(request, actor);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRoleRequest request,
            Authentication authentication
    ) {
        AuthenticatedUser actor = contextResolver.requireCurrentUser(authentication);
        return ResponseEntity.ok(userManagementService.updateRole(id, request, actor));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserStatusRequest request,
            Authentication authentication
    ) {
        AuthenticatedUser actor = contextResolver.requireCurrentUser(authentication);
        return ResponseEntity.ok(userManagementService.updateStatus(id, request, actor));
    }
}

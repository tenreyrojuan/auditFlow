package com.auditflow.identity.application;

import com.auditflow.audit.application.AuditTrailRecorder;
import com.auditflow.identity.domain.User;
import com.auditflow.identity.domain.UserRole;
import com.auditflow.identity.infrastructure.persistence.JpaUserRepository;
import com.auditflow.shared.application.PageRequests;
import com.auditflow.shared.domain.DomainException;
import com.auditflow.shared.domain.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

/**
 * Application service for tenant-scoped user administration and self-service password rotation.
 * Every lifecycle mutation appends an immutable audit log entry inside the same transaction.
 */
@Service
public class UserManagementService {

    private static final String AUDIT_ENTITY_TYPE = "USER";

    private final JpaUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditTrailRecorder auditTrailRecorder;

    public UserManagementService(
            JpaUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuditTrailRecorder auditTrailRecorder
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditTrailRecorder = auditTrailRecorder;
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponse<UserResponse> listUsers(String tenantId, int page, int size) {
        Page<UserResponse> users = userRepository
                .findByTenantIdAndDeletedAtIsNullOrderByCreatedAtDesc(tenantId, PageRequests.of(page, size))
                .map(UserResponse::from);
        return PageResponse.from(users);
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse createUser(CreateUserRequest request, AuthenticatedUser actor) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByTenantIdAndEmail(actor.tenantId(), normalizedEmail)) {
            throw new DomainException(
                    "USER_ALREADY_EXISTS",
                    "Ya existe un usuario registrado con el correo " + normalizedEmail + " en este espacio de trabajo.",
                    HttpStatus.CONFLICT
            );
        }

        User saved = userRepository.save(new User(
                actor.tenantId(),
                normalizedEmail,
                passwordEncoder.encode(request.password()),
                request.fullName().trim(),
                request.role()
        ));

        auditTrailRecorder.record(new AuditTrailRecorder.AuditEntryCommand(
                actor.tenantId(),
                AUDIT_ENTITY_TYPE,
                saved.getId(),
                "USER_CREATED",
                null,
                saved.getRole().name(),
                actor.userId(),
                actor.role().name(),
                "Alta de usuario " + saved.getEmail(),
                null
        ));

        return UserResponse.from(saved);
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse updateRole(Long userId, UpdateUserRoleRequest request, AuthenticatedUser actor) {
        User user = requireTenantUser(userId, actor.tenantId());
        UserRole previousRole = user.getRole();
        UserRole targetRole = request.role();

        if (previousRole == UserRole.ADMIN && targetRole != UserRole.ADMIN
                && userRepository.countByTenantIdAndRoleAndActiveTrueAndDeletedAtIsNull(actor.tenantId(), UserRole.ADMIN) <= 1) {
            throw new DomainException(
                    "LAST_ADMIN_PROTECTED",
                    "No se puede quitar el rol ADMIN al único administrador activo del espacio de trabajo.",
                    HttpStatus.CONFLICT
            );
        }

        user.changeRole(targetRole);
        User saved = userRepository.save(user);

        auditTrailRecorder.record(new AuditTrailRecorder.AuditEntryCommand(
                actor.tenantId(),
                AUDIT_ENTITY_TYPE,
                saved.getId(),
                "USER_ROLE_CHANGED",
                previousRole.name(),
                targetRole.name(),
                actor.userId(),
                actor.role().name(),
                "Cambio de rol para " + saved.getEmail(),
                null
        ));

        return UserResponse.from(saved);
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse updateStatus(Long userId, UpdateUserStatusRequest request, AuthenticatedUser actor) {
        User user = requireTenantUser(userId, actor.tenantId());
        boolean previousActive = user.isActive();
        boolean targetActive = request.active();

        if (!targetActive && user.getId().equals(actor.userId())) {
            throw new DomainException(
                    "SELF_DEACTIVATION_FORBIDDEN",
                    "No podés desactivar tu propia cuenta de administrador.",
                    HttpStatus.CONFLICT
            );
        }

        if (!targetActive && user.getRole() == UserRole.ADMIN
                && userRepository.countByTenantIdAndRoleAndActiveTrueAndDeletedAtIsNull(actor.tenantId(), UserRole.ADMIN) <= 1) {
            throw new DomainException(
                    "LAST_ADMIN_PROTECTED",
                    "No se puede desactivar al único administrador activo del espacio de trabajo.",
                    HttpStatus.CONFLICT
            );
        }

        user.setActive(targetActive);
        User saved = userRepository.save(user);

        auditTrailRecorder.record(new AuditTrailRecorder.AuditEntryCommand(
                actor.tenantId(),
                AUDIT_ENTITY_TYPE,
                saved.getId(),
                "USER_STATUS_CHANGED",
                previousActive ? "ACTIVE" : "INACTIVE",
                targetActive ? "ACTIVE" : "INACTIVE",
                actor.userId(),
                actor.role().name(),
                (targetActive ? "Activación" : "Desactivación") + " de usuario " + saved.getEmail(),
                null
        ));

        return UserResponse.from(saved);
    }

    @Transactional
    @PreAuthorize("isAuthenticated()")
    public void changeOwnPassword(ChangePasswordRequest request, AuthenticatedUser actor) {
        User user = requireTenantUser(actor.userId(), actor.tenantId());
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new DomainException(
                    "INVALID_CURRENT_PASSWORD",
                    "La contraseña actual ingresada es incorrecta.",
                    HttpStatus.BAD_REQUEST
            );
        }

        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new DomainException(
                    "PASSWORD_UNCHANGED",
                    "La nueva contraseña debe ser diferente a la contraseña actual.",
                    HttpStatus.BAD_REQUEST
            );
        }

        user.changePasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        auditTrailRecorder.record(new AuditTrailRecorder.AuditEntryCommand(
                actor.tenantId(),
                AUDIT_ENTITY_TYPE,
                user.getId(),
                "PASSWORD_CHANGED",
                null,
                null,
                actor.userId(),
                actor.role().name(),
                "Rotación de contraseña por el propio usuario",
                null
        ));
    }

    private User requireTenantUser(Long userId, String tenantId) {
        return userRepository.findByIdAndTenantIdAndDeletedAtIsNull(userId, tenantId)
                .orElseThrow(() -> new DomainException(
                        "USER_NOT_FOUND",
                        "No se encontró el usuario con id " + userId + ".",
                        HttpStatus.NOT_FOUND
                ));
    }
}

package com.auditflow.identity.infrastructure.persistence;

import com.auditflow.identity.domain.User;
import com.auditflow.identity.domain.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JpaUserRepository extends JpaRepository<User, Long> {

    Optional<User> findByIdAndDeletedAtIsNull(Long id);

    Optional<User> findByIdAndTenantIdAndDeletedAtIsNull(Long id, String tenantId);

    Optional<User> findByTenantIdAndEmailAndDeletedAtIsNull(String tenantId, String email);

    Optional<User> findByEmailAndDeletedAtIsNull(String email);

    List<User> findAllByEmailAndDeletedAtIsNull(String email);

    boolean existsByEmail(String email);

    boolean existsByTenantIdAndEmail(String tenantId, String email);

    Page<User> findByTenantIdAndDeletedAtIsNullOrderByCreatedAtDesc(String tenantId, Pageable pageable);

    long countByRoleAndActiveTrueAndDeletedAtIsNull(UserRole role);

    long countByTenantIdAndRoleAndActiveTrueAndDeletedAtIsNull(String tenantId, UserRole role);
}

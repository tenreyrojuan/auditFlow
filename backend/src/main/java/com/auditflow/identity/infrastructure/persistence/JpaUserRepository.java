package com.auditflow.identity.infrastructure.persistence;

import com.auditflow.identity.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface JpaUserRepository extends JpaRepository<User, Long> {

    Optional<User> findByTenantIdAndEmailAndDeletedAtIsNull(String tenantId, String email);

    Optional<User> findByEmailAndDeletedAtIsNull(String email);

    boolean existsByEmail(String email);
}

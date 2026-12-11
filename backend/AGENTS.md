# AuditFlow Backend — Engineering Rules (`backend/AGENTS.md`)

## 1. Runtime & Build Constraints
- **Stack:** Java 25 (`release=25`), Maven, Spring Boot 3.5.x, MySQL 8.4 LTS.
- **NO Lombok:** Strictly forbidden. Use **Java Records** for DTOs, Commands, Queries, Responses, and `@ConfigurationProperties`. Use plain Java classes with explicit constructors, getters, and domain methods for JPA entities.
- **MapStruct:** Use for non-trivial entity/DTO mappings only (`componentModel=spring`). Avoid redundant mappers when a 1-line factory/record constructor is clearer.

## 2. Architecture (Modular Monolith + Pragmatic Hexagonal)
- Root package: `com.auditflow`.
- Modules: `shared`, `identity`, `ingestion`, `reconciliation`, `audit`.
- Standard layers inside each module:
  - `domain/` — Entities, Value Objects, Enums, State Machines, Strategy interfaces, Domain Exceptions.
  - `application/` — Use-case services, Ports, Commands/Responses (Records).
  - `infrastructure/web/` — REST Controllers (`/api/v1/...`), request validation, RFC 7807 error mapping.
  - `infrastructure/persistence/` — JPA repositories (writes) and JDBC repositories (heavy reads/joins).
  - Additional adapters (`infrastructure/security/`, `infrastructure/batch/`) only where needed.

## 3. Data Integrity, Financial Precision & Persistence
- **Money:** Always `java.math.BigDecimal` (scale 4, `RoundingMode.HALF_EVEN`) mapped to MySQL `DECIMAL(19,4)`. Never `double` or `float`.
- **Timestamps:** Always `java.time.Instant` in UTC mapped to MySQL `TIMESTAMP(6)`.
- **No Physical Deletes:** Never execute `DELETE` on `users`, `ingestion_batches`, `financial_records`, `reconciliation_anomalies`, or `audit_logs`. Use `deleted_at` soft deletes (`BaseAuditEntity.markDeleted()`). `audit_logs` is strictly append-only (no `UPDATE`, no `DELETE`).
- **Light CQRS:**
  - Use **Spring Data JPA** for transactional writes, single-entity state transitions, and simple lookups (`open-in-view=false`, `ddl-auto=validate`).
  - Use **Spring JDBC (`NamedParameterJdbcTemplate`) / native SQL** for heavy multi-table reconciliation joins, aggregations, and bulk ingestion queries.
- **Flyway Mandatory:** All schema/index/view changes go in versioned `src/main/resources/db/migration/V{N}__{description}.sql`. Never alter existing applied migrations.
- **Idempotency:** File ingestion must compute SHA-256 (`HashUtils`) and enforce uniqueness via `ingestion_batches.file_hash`.

## 4. Domain Patterns & Security
- **Strategy Pattern:** Every reconciliation rule implements `ReconciliationRuleStrategy` as a Spring bean discovered by `ReconciliationEngine`.
- **State Machine:** Anomaly transitions must go exclusively through `AnomalyStatus.transitionTo(...)` (`DETECTED -> IN_REVIEW -> RECONCILED | OBSERVED -> CLOSED`). Every transition must persist an `audit_logs` entry inside the same `@Transactional` boundary.
- **Security:** Stateless JWT Bearer (`Authorization: Bearer <token>`), roles `ANALYST`, `SUPERVISOR`, `ADMIN`. Enforce `@PreAuthorize` on sensitive endpoints and always scope queries by `tenant_id` from `AuthenticatedUser`.
- **Error Handling:** Throw domain exceptions; let `GlobalExceptionHandler` return RFC 7807 `ProblemDetail`.

## 5. Testing
- **NO H2:** Never add H2 or in-memory SQL dialects.
- **Testcontainers Mandatory:** Integration and repository tests must extend `AbstractIntegrationTest` (MySQL 8.4 container + Flyway migrations).

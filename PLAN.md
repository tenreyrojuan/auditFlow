# AuditFlow — Plan de Ejecución por Fases

Hoja de ruta incremental para construir el sistema módulo por módulo sobre el scaffolding inicial.

## Fase 1 — Identidad, Seguridad y Trazabilidad Base (`identity` + `audit`)
- Implementar autenticación (`POST /api/v1/auth/login`), gestión inicial de usuarios/tenants y emisión/validación de JWT Bearer con roles (`ANALYST`, `SUPERVISOR`, `ADMIN`).
- Implementar el servicio append-only de `audit_logs` y la consulta paginada para supervisores/administradores.
- Integrar pantalla de login, guardado seguro de sesión en `AuthContext` y visualización básica de trazabilidad en el frontend.
- Tests de integración con Testcontainers (MySQL 8.4) para auth, RBAC y registro inmutable de auditoría.

## Fase 2 — Ingesta Idempotente y Procesamiento Batch (`ingestion`)
- Implementar carga de archivos (CSV/XLSX de AFIP, extractos bancarios y mayor contable) con cálculo de SHA-256 y rechazo idempotente de duplicados (`UNIQUE(file_hash)`).
- Configurar jobs y steps chunk-oriented de Spring Batch para parsear, validar montos (`BigDecimal`), normalizar CUIT/fechas y persistir `financial_records`.
- Construir el módulo frontend `uploads` con seguimiento de estado de lotes y tabla paginada server-side.
- Tests de integración con archivos válidos, filas erróneas y reintento duplicado por hash.

## Fase 3 — Motor de Conciliación y Máquina de Estados (`reconciliation`)
- Implementar estrategias concretas de `ReconciliationRuleStrategy` (duplicados, diferencias de importe AFIP vs. ERP, comprobantes sin contrapartida bancaria, saltos/anomalías de monto) usando SQL nativo / JDBC (`NamedParameterJdbcTemplate`) para cruces pesados.
- Exponer endpoints transaccionales para transiciones de estado (`DETECTED -> IN_REVIEW -> RECONCILED | OBSERVED -> CLOSED`) con registro obligatorio en `audit_logs` y reglas por rol (`SUPERVISOR`/`ADMIN` para cierre).
- Construir el módulo frontend `reconciliation` con TanStack Table server-side, filtros combinados y mutaciones pesimistas.

## Fase 4 — Vistas Power BI, Endurecimiento y Operación
- Validar y optimizar índices y vistas SQL (`vw_pbi_reconciliation_summary`, `vw_pbi_anomalies_detail`) con `EXPLAIN` sobre volúmenes realistas y usuario MySQL de solo lectura para Power BI.
- Añadir observabilidad (Actuator health/metrics, logging estructurado con `tenantId` y `batchId`), pruebas de carga de ingesta/conciliación y checklist de despliegue.

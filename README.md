# AuditFlow

Plataforma full-stack de **auditoría financiera y conciliación contable** orientada a entornos corporativos y estudios contables. Permite ingerir lotes CSV de múltiples fuentes con control estricto de idempotencia, ejecutar reglas de cruce financiero sobre MySQL, resolver anomalías mediante una máquina de estados controlada por roles y exponer trazabilidad inmutable junto con vistas analíticas para Power BI.

---

## Arquitectura y Decisiones Técnicas

AuditFlow está construido como un **Monolito Modular** con separación hexagonal pragmática en el backend y arquitectura modular estrictamente alineada a **SOLID** en el frontend.

```mermaid
flowchart LR
    UI["Frontend (React 19 + TS Strict)<br/>Tailwind v4 OKLCH · TanStack Query/Table"] -->|REST + JWT + RFC 7807| API["Backend (Spring Boot 3.5 · Java 25)<br/>Monolito Modular"]

    subgraph API [Módulos del Backend]
        ID["identity<br/>JWT · RBAC"]
        ING["ingestion<br/>SHA-256 · Spring Batch"]
        REC["reconciliation<br/>Strategy Engine · State Machine"]
        AUD["audit<br/>Append-Only Trail"]
    end

    ING -->|JdbcBatchItemWriter chunks 500| DB[(MySQL 8.4 + Flyway)]
    REC -->|CQRS ligero: JDBC nativo + JPA| DB
    AUD -->|INSERT only| DB
    ID -->|JPA| DB
    DB -->|Vistas SQL V2| PBI["Power BI<br/>(Conexión directa)"]
```

### Principios clave de ingeniería
* **Aritmética financiera exacta:** Todos los importes se procesan con `BigDecimal` en Java y `DECIMAL(19,4)` en MySQL. No se utiliza coma flotante (`float`/`double`) en ninguna capa.
* **Idempotencia en ingesta (SHA-256):** Cada archivo CSV subido se identifica por su hash criptográfico. Reintentos o cargas repetidas devuelven `409 Conflict` (`RFC 7807 ProblemDetail`) sin duplicar asientos.
* **CQRS ligero para alto volumen:** Las escrituras de negocio utilizan Spring Data JPA, mientras que la ingesta masiva (`JdbcBatchItemWriter`) y los cruces de conciliación (`JdbcTemplate` con SQL nativo sobre índices compuestos) evitan la sobrecarga de hidratar grafos de entidades en memoria.
* **Máquina de estados e inmutabilidad:** Las transiciones de anomalías están validadas en el dominio y el registro de auditoría es estrictamente *append-only* (sin operaciones `UPDATE` ni `DELETE`).
* **UI pesimista en operaciones críticas:** El frontend nunca aplica *optimistic updates* sobre cambios de estado contable; bloquea la acción hasta recibir confirmación del servidor y traduce errores `ProblemDetail` al usuario.
* **Cero Lombok y código explícito:** El backend utiliza Java 25 puro y `record` para DTOs, priorizando legibilidad, inmutabilidad y ausencia de generación oculta de bytecode.
* **Tests de integración reales (sin H2):** Toda la suite de integración corre contra contenedores reales de **MySQL 8.4** mediante Testcontainers, validando migraciones de Flyway, Spring Batch, seguridad y vistas SQL.

---

## Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Backend** | Java 25, Spring Boot 3.5.16, Spring Security (JWT), Spring Data JPA, Spring JDBC, Spring Batch, Flyway, Maven |
| **Base de Datos & BI** | MySQL 8.4, Vistas SQL analíticas (`V2__powerbi_views.sql`) para Power BI |
| **Testing** | JUnit 5, MockMvc, Testcontainers (MySQL 8.4) |
| **Frontend** | React 19, TypeScript (`strict: true`), Vite, Tailwind CSS v4 (tokens semánticos en `OKLCH`), TanStack Query, TanStack Table, Axios, React Router, Lucide React |
| **Infraestructura local** | Docker Compose |

---

## Módulos y Reglas de Negocio

### 1. Identidad y Control de Acceso (RBAC)

| Rol | Cargas CSV | Ejecutar Conciliación | Revisar / Resolver Anomalías | Cerrar Anomalías (`CLOSED`) | Consultar Auditoría |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`ANALYST`** | Sí | Sí | Sí | No (`403`) | No (`403`) |
| **`SUPERVISOR`** | Sí | Sí | Sí | Sí | Sí |
| **`ADMIN`** | Sí | Sí | Sí | Sí | Sí |

### 2. Motor de Conciliación (`Strategy Pattern`)
Implementado sobre la interfaz `ReconciliationRuleStrategy` para incorporar nuevas reglas sin modificar el motor (`Open/Closed Principle`):
* **`DuplicateRecordRuleStrategy` (`HIGH`):** Detecta comprobantes repetidos dentro del mismo `tenant_id` y `source_type` por coincidencia de `cuit`, `amount` y `reference_number`.
* **`UnmatchedCounterpartRuleStrategy` (`MEDIUM`/`HIGH`):** Detecta comprobantes de compra/venta sin contrapartida bancaria coincidente por `cuit` y `amount` dentro de una ventana de ±3 días respecto a `issue_date`.

### 3. Máquina de Estados de Anomalías

```mermaid
stateDiagram-v2
    [*] --> DETECTED
    DETECTED --> IN_REVIEW : ANALYST / SUPERVISOR / ADMIN
    IN_REVIEW --> RECONCILED : ANALYST / SUPERVISOR / ADMIN
    IN_REVIEW --> OBSERVED : ANALYST / SUPERVISOR / ADMIN
    RECONCILED --> CLOSED : Solo SUPERVISOR / ADMIN
    OBSERVED --> CLOSED : Solo SUPERVISOR / ADMIN
    CLOSED --> [*] : Inmutable (409 Conflict si se intenta modificar)
```

---

## Endpoints Principales de la API

* **Auth:**
  * `POST /api/v1/auth/login` — Autenticación y emisión de JWT.
  * `GET /api/v1/auth/me` — Perfil y rol del usuario autenticado.
* **Ingesta:**
  * `POST /api/v1/ingestions/upload` — Carga `multipart/form-data` de CSV con validación SHA-256 y procesamiento Spring Batch.
  * `GET /api/v1/ingestions` — Historial paginado de lotes importados.
  * `GET /api/v1/ingestions/{id}` — Detalle y estado de un lote.
* **Conciliación:**
  * `POST /api/v1/reconciliations/run` — Dispara el motor de reglas sobre los registros del tenant.
  * `GET /api/v1/reconciliations/anomalies` — Listado paginado con filtros por `status` y `severity`.
  * `PATCH /api/v1/reconciliations/anomalies/{id}/status` — Transición controlada de estado con nota de resolución y registro en auditoría.
* **Auditoría:**
  * `GET /api/v1/audit-logs` — Consulta paginada del log inmutable (filtrable por `entityType` y `entityId`, restringida a `SUPERVISOR`/`ADMIN`).

---

## Estructura del Repositorio

```text
auditflow/
├── docker-compose.yml               # MySQL 8.4 para desarrollo local
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/auditflow/
│       │   ├── identity/            # Usuarios, JWT, SecurityConfig, Seeder dev
│       │   ├── ingestion/           # Subida CSV, SHA-256, Job Spring Batch
│       │   ├── reconciliation/      # Strategy Engine, JDBC matching, State Machine
│       │   ├── audit/               # Registro append-only y consulta paginada
│       │   └── shared/              # GlobalExceptionHandler (RFC 7807), PageResponse, HashUtils
│       ├── main/resources/db/migration/
│       │   ├── V1__init_schema.sql  # Tablas transaccionales e índices compuestos
│       │   └── V2__powerbi_views.sql# Vistas SQL optimizadas para BI
│       └── test/java/com/auditflow/ # Tests de integración con Testcontainers
└── frontend/
    └── src/
        ├── app/                     # Router, AuthContext, QueryClient
        ├── shared/                  # httpClient, ProblemDetail parser, UI System (Tinta & Papel OKLCH)
        └── modules/                 # Arquitectura SOLID estricta por dominio
            ├── auth/                # domain/ · api/ · hooks/ · components/ · pages/
            ├── uploads/             # domain/ · api/ · hooks/ · components/ · pages/
            ├── reconciliation/      # domain/ · api/ · hooks/ · components/ · pages/
            └── audit/               # domain/ · api/ · hooks/ · components/ · pages/
```

---

## Puesta en Marcha Local

### Requisitos previos
* **Java 25** y **Maven 3.9+**
* **Node.js 22 LTS** y **npm**
* **Docker** y **Docker Compose**

### 1. Levantar MySQL 8.4
Desde la raíz del repositorio:
```bash
docker compose up -d
```

### 2. Iniciar el Backend
```bash
cd backend
mvn spring-boot:run
```
Flyway ejecutará automáticamente `V1__init_schema.sql` y `V2__powerbi_views.sql`. Al iniciar en perfil local (`!test`), `IdentityDataSeeder` crea de forma idempotente dos usuarios de desarrollo (`admin@auditflow.local` y `analyst@auditflow.local`; consultar `IdentityDataSeeder.java` para las credenciales locales por defecto).

### 3. Iniciar el Frontend
En otra terminal:
```bash
cd frontend
npm install
npm run dev
```
La aplicación estará disponible en `http://localhost:5173`.

### Formato de CSV esperado para pruebas
```csv
cuit,issue_date,amount,currency,reference_number,description
30-71123456-9,2026-12-01,12500.5000,ARS,FC-A-0001-00001001,Proveedor Norte SA
30-70987654-1,2026-12-05,8300.2550,ARS,FC-A-0002-00002002,Servicios Sur SRL
```

---

## Ejecución de Tests

La suite de integración levanta automáticamente un contenedor efímero de MySQL 8.4 vía **Testcontainers** (requiere Docker activo):

```bash
cd backend
mvn test
```

Incluye cobertura de integración end-to-end para:
* Autenticación JWT y autorización por rol (`AuthIntegrationTest`).
* Carga de CSV con Spring Batch, exactitud de `BigDecimal` y rechazo de duplicados `409 Conflict` (`IngestionIntegrationTest`).
* Motor de cruces JDBC, máquina de estados estricta, bloqueo por rol `403` e inmutabilidad de cierre `409` (`ReconciliationIntegrationTest`).
* Log de auditoría inmutable y ejecución real de las vistas SQL para Power BI (`AuditAndPowerBiViewsIntegrationTest`).

---

## Integración con Power BI

Las consultas analíticas se desacoplan de la API REST mediante vistas SQL definidas en `backend/src/main/resources/db/migration/V2__powerbi_views.sql`:
* `vw_pbi_reconciliation_summary`: KPIs agregados de anomalías por tenant, estado, severidad y montos involucrados.
* `vw_pbi_anomalies_detail`: Detalle desnormalizado listo para segmentación por fecha, CUIT, regla disparada y estado de resolución.

Para conectar desde Power BI Desktop: **Obtener datos → Base de datos MySQL**, apuntar a la instancia configurada en `docker-compose.yml` (o entorno productivo con usuario de solo lectura) y seleccionar directamente las vistas `vw_pbi_*`.
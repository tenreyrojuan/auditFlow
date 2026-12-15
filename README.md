# AuditFlow

Plataforma full-stack de **auditoría financiera y conciliación contable** orientada a áreas de administración, finanzas y auditoría interna. Reemplaza el cruce manual de planillas por ingesta CSV idempotente, detección automática de desvíos sobre MySQL, flujo de resolución con segregación de roles, auditoría inmutable y vistas analíticas listas para Power BI.

## Capacidades principales

* **Detección de duplicados:** identifica comprobantes repetidos por CUIT, referencia e importe dentro de una misma fuente antes de su liquidación.
* **Cruce fiscal-bancario:** detecta comprobantes de compra/venta sin contrapartida bancaria dentro de una ventana de ±3 días.
* **Ingesta idempotente:** valida el contenido de cada archivo CSV mediante hash SHA-256 para evitar reprocesos accidentales (`409 Conflict`).
* **Segregación de funciones y trazabilidad:** los analistas investigan y resuelven desvíos, pero solo supervisores o administradores pueden cerrarlos definitivamente; cada transición queda registrada en un log inmutable.
* **Precisión financiera exacta:** todos los importes se persisten y procesan con precisión decimal fija (`DECIMAL(19,4)` / `BigDecimal`) y marcas de tiempo en UTC.

---

## Arquitectura

```mermaid
flowchart LR
    UI["Frontend<br/>React 19 · TypeScript · Vite"] -->|REST · JWT · RFC 7807| API["Backend<br/>Spring Boot 3.5 · Java 25"]
    API -->|Ingesta batch · Conciliación · Auditoría| DB[(MySQL 8.4 + Flyway)]
    DB -->|Vistas solo lectura vw_pbi_*| PBI["Power BI"]
```

El backend está organizado como un monolito modular separado por dominio (`identity`, `ingestion`, `reconciliation`, `audit`, `shared`). Las escrituras transaccionales corren sobre JPA, mientras que la ingesta masiva usa Spring Batch y los cruces de conciliación ejecutan consultas SQL directas sobre índices compuestos.

### Stack

| Capa | Tecnologías |
| :--- | :--- |
| **Backend** | Java 25, Spring Boot 3.5, Spring Security (JWT), Spring Data JPA, Spring JDBC, Spring Batch, Flyway, Bucket4j, Caffeine |
| **Base de datos & BI** | MySQL 8.4, vistas SQL analíticas para Power BI |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Query, TanStack Table, Axios, React Router |
| **Testing & Entorno** | JUnit 5, MockMvc, Testcontainers (MySQL 8.4), Docker Compose |

---

## Reglas de negocio y permisos

### Roles (RBAC)

| Rol | Cargas CSV | Ejecutar conciliación | Revisar / Resolver anomalías | Cerrar anomalías (`CLOSED`) | Consultar auditoría |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`ANALYST`** | Sí | Sí | Sí | No (`403`) | No (`403`) |
| **`SUPERVISOR`** | Sí | Sí | Sí | Sí | Sí |
| **`ADMIN`** | Sí | Sí | Sí | Sí | Sí |

### Reglas de conciliación

El motor evalúa reglas extensibles de forma independiente por tenant y lote:

* **Comprobantes duplicados (`HIGH`):** detecta registros repetidos dentro de una misma fuente (`source_type`) con igual CUIT, importe y número de referencia.
* **Sin contrapartida bancaria (`MEDIUM` / `HIGH`):** detecta comprobantes de compras o ventas sin movimiento bancario equivalente en CUIT e importe dentro de ±3 días de la fecha de emisión.

### Ciclo de vida de anomalías

```mermaid
stateDiagram-v2
    [*] --> DETECTED
    DETECTED --> IN_REVIEW : ANALYST / SUPERVISOR / ADMIN
    IN_REVIEW --> RECONCILED : ANALYST / SUPERVISOR / ADMIN
    IN_REVIEW --> OBSERVED : ANALYST / SUPERVISOR / ADMIN
    RECONCILED --> CLOSED : Solo SUPERVISOR / ADMIN
    OBSERVED --> CLOSED : Solo SUPERVISOR / ADMIN
    CLOSED --> [*] : Inmutable (409 Conflict)
```

---

## Endpoints principales

Todos los endpoints privados requieren `Authorization: Bearer <JWT>`, devuelven errores en formato **RFC 7807 (`application/problem+json`)** y aplican rate limiting por IP con cabecera `Retry-After` (`429 Too Many Requests`).

* **Auth & Usuarios**
  * `POST /api/v1/auth/login` — Autenticación y emisión de JWT (soporta `tenantId` opcional en entornos multi-tenant).
  * `GET /api/v1/auth/me` — Perfil y rol del usuario autenticado.
  * `PATCH /api/v1/auth/password` — Rotación de contraseña del usuario autenticado.
  * `GET /api/v1/users`, `POST /api/v1/users`, `PATCH /api/v1/users/{id}/role`, `PATCH /api/v1/users/{id}/status` — Administración de usuarios (`ADMIN`).
* **Ingesta**
  * `POST /api/v1/ingestions/upload` — Carga `multipart/form-data` de archivos `.csv` (máx. `10 MB`).
  * `GET /api/v1/ingestions` — Listado paginado de lotes.
  * `GET /api/v1/ingestions/{id}` — Detalle y estado de un lote.
* **Conciliación**
  * `POST /api/v1/reconciliations/run` — Ejecuta el motor de reglas (serializado por tenant).
  * `GET /api/v1/reconciliations/anomalies` — Listado paginado filtrable por `status` y `severity`.
  * `GET /api/v1/reconciliations/anomalies/{id}` — Detalle de una anomalía.
  * `PATCH /api/v1/reconciliations/anomalies/{id}/status` — Transición de estado con nota de resolución y registro en auditoría.
* **Auditoría**
  * `GET /api/v1/audit-logs` — Consulta paginada del log inmutable (`SUPERVISOR` / `ADMIN`), filtrable por `entityType` y `entityId`.
  * `GET /api/v1/audit-logs/{id}` — Detalle de un evento de auditoría (`SUPERVISOR` / `ADMIN`).

---

## Puesta en marcha local

### Requisitos previos

* **Java 25** y **Maven 3.9+**
* **Node.js 22 LTS** y **npm**
* **Docker** y **Docker Compose**

### 1. Base de datos (MySQL 8.4)

```bash
docker compose up -d
```

### 2. Backend

```bash
cd backend
mvn spring-boot:run
```

Flyway aplica automáticamente el esquema y las vistas analíticas al iniciar. En entornos que no sean `prod` ni `test`, el seeder local crea dos usuarios de prueba (`admin@auditflow.local` y `analyst@auditflow.local`; ver [IdentityDataSeeder.java](backend/src/main/java/com/auditflow/identity/infrastructure/persistence/IdentityDataSeeder.java)).

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Disponible en `http://localhost:5173`. Desde **Cargas CSV → Importar CSV** se puede descargar una plantilla de ejemplo.

### Variables de entorno

Consultar [`.env.example`](.env.example) para la lista completa. Variables críticas para producción (`SPRING_PROFILES_ACTIVE=prod`):

| Variable | Descripción | Requerida en `prod` |
| :--- | :--- | :---: |
| `SPRING_PROFILES_ACTIVE` | Debe fijarse en `prod` (desactiva seeders dev y exige secretos) | Sí |
| `JWT_SECRET` | Clave HMAC-SHA256 aleatoria para firmar tokens (mínimo 32 bytes) | Sí |
| `CORS_ALLOWED_ORIGINS` | Orígenes permitidos separados por coma (sin `*`) | Sí |
| `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE` | Conexión a MySQL 8.4 (con `MYSQL_SSL_MODE=REQUIRED`) | Sí |
| `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` | Credenciales de base de datos | Sí |
| `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | Provisiona de forma idempotente el `ADMIN` inicial en producción | Inicial |
| `APP_SEED_DEMO_ENABLED` | Habilita el seeder idempotente de datos demo (`true` / `false`, por defecto `false`) | No |
| `APP_SEED_DEMO_PASSWORD` | Contraseña inicial para los usuarios corporativos demo (opcional) | No |
| `VITE_API_URL` | URL base del backend (vacío `""` detrás del proxy Nginx de producción) | Opcional |
| `VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD` | Credenciales opcionales para habilitar el acceso de prueba en un clic en `/login` (oculto si faltan o están vacías) | Opcional |

### Despliegue en producción (Docker Compose)

```bash
cp .env.example .env
# Editar .env con secretos fuertes, SPRING_PROFILES_ACTIVE=prod y BOOTSTRAP_ADMIN_*
docker compose -f docker-compose.prod.yml up -d --build
```

El stack productivo corre MySQL y el backend en una red privada interna (sin exponer `3306` ni `8080` al exterior) y sirve el frontend junto con el reverse proxy `/api/*` mediante Nginx no-root (`frontend/nginx.conf`). Ubicar un terminador TLS (Caddy, Traefik, Nginx o ALB) delante del puerto expuesto para habilitar HTTPS/HSTS.

### Formato CSV esperado

```csv
cuit,issue_date,amount,currency,reference_number,description
30-71123456-9,2026-12-01,12500.5000,ARS,FC-A-0001-00001001,Proveedor Norte SA
30-70987654-1,2026-12-05,8300.2550,ARS,FC-A-0002-00002002,Servicios Sur SRL
```

### Datos demo y archivos CSV de prueba

El proyecto incluye **10 archivos CSV realistas** que simulan 5 meses consecutivos de operación corporativa (`2026-08` a `2026-12`), disponibles en:

* `backend/src/main/resources/seed/` — cargados automáticamente desde el classpath por [`DemoDataSeedRunner`](backend/src/main/java/com/auditflow/shared/infrastructure/seed/DemoDataSeedRunner.java).
* `samples/csv/` — copia visible en el repositorio lista para cargas manuales desde la UI durante demostraciones en vivo (`extracto_bancario_2026_08.csv` ... `2026_12.csv` y `comprobantes_2026_08.csv` ... `2026_12.csv`).

Para inicializar automáticamente usuarios corporativos, lotes CSV, conciliaciones, flujos de resolución y trazabilidad histórica al arrancar el backend:

```bash
APP_SEED_DEMO_ENABLED=true mvn spring-boot:run
```

El seeder corre después de `ProductionAdminBootstrapRunner` / `IdentityDataSeeder` (`@Order(100)`), utiliza un bloqueo asesor en MySQL/TiDB y valida hashes SHA-256 y usuarios existentes para garantizar **idempotencia estricta** ante reinicios múltiples (ej. Azure Container Apps). Por defecto permanece deshabilitado (`APP_SEED_DEMO_ENABLED=false`).

---

## Tests

La suite de integración levanta un contenedor efímero de MySQL 8.4 con **Testcontainers** (requiere Docker activo):

```bash
# Backend
cd backend && mvn test

# Frontend (typecheck + build)
cd frontend && npm run build
```

---

## Integración con Power BI

Las consultas analíticas se exponen mediante vistas SQL de solo lectura definidas en [V2__powerbi_views.sql](backend/src/main/resources/db/migration/V2__powerbi_views.sql):

* `vw_pbi_reconciliation_summary` — KPIs agregados de anomalías por estado, severidad y montos.
* `vw_pbi_anomalies_detail` — Detalle desnormalizado por fecha, CUIT, regla y estado de resolución.

Desde Power BI Desktop: **Obtener datos → Base de datos MySQL**, conectar con el usuario de solo lectura creado con [`scripts/powerbi-readonly-user.sql`](scripts/powerbi-readonly-user.sql) y seleccionar las vistas `vw_pbi_*`.

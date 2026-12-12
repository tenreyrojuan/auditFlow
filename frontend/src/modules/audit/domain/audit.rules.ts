import type { AuditBadgeTone, AuditEntityTypeOption } from './audit.types';

export const DEFAULT_AUDIT_PAGE_SIZE = 20;

export const EMPTY_AUDIT_PAYLOAD_LABEL = 'Sin detalle técnico registrado.';

export const AUDIT_ENTITY_TYPE_LABELS: Readonly<Record<string, string>> = {
  INGESTION_BATCH: 'Lote de ingesta',
  UPLOAD_BATCH: 'Lote de carga',
  RECONCILIATION_RESULT: 'Resultado de conciliación',
  RECONCILIATION_CASE: 'Caso de conciliación',
  ANOMALY: 'Anomalía',
  BANK_TRANSACTION: 'Movimiento bancario',
  ERP_TRANSACTION: 'Asiento ERP',
  TRANSACTION: 'Transacción',
  USER: 'Usuario',
  AUDIT_LOG: 'Registro de auditoría',
};

export const AUDIT_ENTITY_TYPE_OPTIONS: readonly AuditEntityTypeOption[] = Object.entries(
  AUDIT_ENTITY_TYPE_LABELS,
).map(([value, label]) => ({ value, label }));

export const AUDIT_ACTION_LABELS: Readonly<Record<string, string>> = {
  CREATED: 'Creación',
  UPDATED: 'Actualización',
  SOFT_DELETED: 'Baja lógica',
  STATE_TRANSITION: 'Cambio de estado',
  STATUS_CHANGE: 'Cambio de estado',
  STATUS_UPDATED: 'Cambio de estado',
  BATCH_UPLOADED: 'Lote cargado',
  BATCH_CREATED: 'Lote creado',
  BATCH_PROCESSED: 'Lote procesado',
  BATCH_FAILED: 'Lote fallido',
  RECONCILIATION_STARTED: 'Conciliación iniciada',
  RECONCILIATION_COMPLETED: 'Conciliación completada',
  RECONCILIATION_UPDATED: 'Conciliación actualizada',
  ANOMALY_DETECTED: 'Anomalía detectada',
  ANOMALY_REVIEWED: 'Anomalía en revisión',
  ANOMALY_RECONCILED: 'Anomalía conciliada',
  ANOMALY_OBSERVED: 'Anomalía observada',
  ANOMALY_CLOSED: 'Anomalía cerrada',
  EXPORTED: 'Exportación',
  LOGIN_SUCCESS: 'Inicio de sesión',
  LOGIN_FAILED: 'Acceso fallido',
  ROLE_CHANGED: 'Cambio de rol',
};

const AUDIT_STATE_LABELS: Readonly<Record<string, string>> = {
  DETECTED: 'Detectada',
  IN_REVIEW: 'En revisión',
  RECONCILED: 'Conciliada',
  OBSERVED: 'Observada',
  CLOSED: 'Cerrada',
  PENDING: 'Pendiente',
  PROCESSING: 'Procesando',
  PROCESSED: 'Procesado',
  COMPLETED: 'Completado',
  FAILED: 'Fallido',
  REJECTED: 'Rechazado',
  MATCHED: 'Conciliado',
  UNMATCHED: 'Sin conciliar',
};

const ACTOR_ROLE_LABELS: Readonly<Record<string, string>> = {
  ANALYST: 'Analista',
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Administrador',
  SYSTEM: 'Sistema',
};

const BUENOS_AIRES_DATETIME_FORMATTER = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function humanizeCode(code: string): string {
  const normalized = code.trim();
  if (!normalized) {
    return '—';
  }
  return normalized
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .replace(/(^|\s)\S/g, (char) => char.toUpperCase());
}

export function getAuditEntityTypeLabel(entityType: string): string {
  const key = entityType.trim().toUpperCase();
  return AUDIT_ENTITY_TYPE_LABELS[key] ?? humanizeCode(entityType);
}

export function getAuditActionLabel(action: string): string {
  const key = action.trim().toUpperCase();
  return AUDIT_ACTION_LABELS[key] ?? humanizeCode(action);
}

export function getAuditActionTone(action: string): AuditBadgeTone {
  const key = action.trim().toUpperCase();
  if (key.includes('FAIL') || key.includes('DELETE') || key.includes('REJECT')) {
    return 'danger';
  }
  if (key.includes('OBSERV') || key.includes('DETECT') || key.includes('WARN')) {
    return 'warning';
  }
  if (key.includes('RECONCIL') || key.includes('COMPLET') || key.includes('PROCESS')) {
    return 'success';
  }
  if (key.includes('CLOSE')) {
    return 'closed';
  }
  if (key.includes('TRANSITION') || key.includes('STATUS') || key.includes('UPLOAD') || key.includes('CREATE')) {
    return 'info';
  }
  return 'neutral';
}

export function getAuditStateLabel(state: string): string {
  const key = state.trim().toUpperCase();
  return AUDIT_STATE_LABELS[key] ?? humanizeCode(state);
}

export function getAuditStateTone(state: string): AuditBadgeTone {
  const key = state.trim().toUpperCase();
  switch (key) {
    case 'RECONCILED':
    case 'PROCESSED':
    case 'COMPLETED':
    case 'MATCHED':
      return 'success';
    case 'IN_REVIEW':
    case 'PROCESSING':
    case 'PENDING':
      return 'info';
    case 'DETECTED':
    case 'OBSERVED':
    case 'UNMATCHED':
      return 'warning';
    case 'FAILED':
    case 'REJECTED':
      return 'danger';
    case 'CLOSED':
      return 'closed';
    default:
      return 'neutral';
  }
}

export function getActorRoleLabel(role: string | null): string {
  if (!role || !role.trim()) {
    return 'Sistema';
  }
  const key = role.trim().toUpperCase();
  return ACTOR_ROLE_LABELS[key] ?? humanizeCode(role);
}

export function formatAuditTimestamp(isoUtc: string): string {
  const parsed = new Date(isoUtc);
  if (Number.isNaN(parsed.getTime())) {
    return isoUtc;
  }
  return BUENOS_AIRES_DATETIME_FORMATTER.format(parsed);
}

export function hasAuditPayload(raw: unknown): boolean {
  if (raw === null || raw === undefined) {
    return false;
  }
  if (typeof raw === 'string') {
    return raw.trim().length > 0;
  }
  return true;
}

export function formatAuditPayload(raw: unknown): string {
  if (raw === null || raw === undefined) {
    return EMPTY_AUDIT_PAYLOAD_LABEL;
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return EMPTY_AUDIT_PAYLOAD_LABEL;
    }

    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (typeof parsed === 'object' && parsed !== null) {
        return JSON.stringify(parsed, null, 2);
      }
      return String(parsed);
    } catch {
      return trimmed;
    }
  }

  if (typeof raw === 'object') {
    try {
      return JSON.stringify(raw, null, 2);
    } catch {
      return String(raw);
    }
  }

  return String(raw);
}

export function parseEntityIdFilter(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return undefined;
  }
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export function validateEntityIdInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (!/^\d+$/.test(trimmed) || parseEntityIdFilter(trimmed) === undefined) {
    return 'Ingresá un identificador numérico entero positivo.';
  }
  return null;
}

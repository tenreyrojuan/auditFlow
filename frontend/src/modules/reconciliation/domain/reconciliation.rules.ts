import type { UserRole } from '@/modules/auth/domain/auth.types';
import type {
  AnomalySeverity,
  AnomalyStatus,
  MonetaryValue,
} from '@/modules/reconciliation/domain/reconciliation.types';
import type { BadgeTone } from '@/shared/ui/StatusBadge';

export const MAX_RESOLUTION_NOTE_LENGTH = 2000;

export const ANOMALY_STATUS_ORDER: readonly AnomalyStatus[] = [
  'DETECTED',
  'IN_REVIEW',
  'RECONCILED',
  'OBSERVED',
  'CLOSED',
];

export const ANOMALY_SEVERITY_ORDER: readonly AnomalySeverity[] = [
  'CRITICAL',
  'HIGH',
  'MEDIUM',
  'LOW',
];

export const ANOMALY_STATUS_LABELS: Record<AnomalyStatus, string> = {
  DETECTED: 'Detectada',
  IN_REVIEW: 'En revisión',
  RECONCILED: 'Conciliada',
  OBSERVED: 'Observada',
  CLOSED: 'Cerrada',
};

export const ANOMALY_STATUS_TONES: Record<AnomalyStatus, BadgeTone> = {
  DETECTED: 'danger',
  IN_REVIEW: 'info',
  RECONCILED: 'success',
  OBSERVED: 'warning',
  CLOSED: 'closed',
};

export const ANOMALY_SEVERITY_LABELS: Record<AnomalySeverity, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Crítica',
};

export const ANOMALY_SEVERITY_TONES: Record<AnomalySeverity, BadgeTone> = {
  LOW: 'neutral',
  MEDIUM: 'info',
  HIGH: 'warning',
  CRITICAL: 'danger',
};

const ARS_CURRENCY_FORMATTER = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const BA_DATETIME_FORMATTER = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function canCloseAnomaly(role: UserRole): boolean {
  return role === 'SUPERVISOR' || role === 'ADMIN';
}

export function getAllowedTransitions(
  status: AnomalyStatus,
  role: UserRole,
): readonly AnomalyStatus[] {
  switch (status) {
    case 'DETECTED':
      return ['IN_REVIEW'];
    case 'IN_REVIEW':
      return ['RECONCILED', 'OBSERVED'];
    case 'RECONCILED':
    case 'OBSERVED':
      return canCloseAnomaly(role) ? ['CLOSED'] : [];
    case 'CLOSED':
      return [];
  }
}

export function requiresSupervisorToClose(status: AnomalyStatus, role: UserRole): boolean {
  return (status === 'RECONCILED' || status === 'OBSERVED') && !canCloseAnomaly(role);
}

export function formatCurrencyArs(value: MonetaryValue | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return String(value);
  }
  return ARS_CURRENCY_FORMATTER.format(numeric);
}

export function formatCuit(cuit: string | null | undefined): string {
  if (!cuit) {
    return '—';
  }
  const digits = cuit.replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 10)}-${digits.slice(10)}`;
  }
  return cuit;
}

export function formatUtcToBaDateTime(isoUtc: string | null | undefined): string {
  if (!isoUtc) {
    return '—';
  }
  const parsed = new Date(isoUtc);
  if (Number.isNaN(parsed.getTime())) {
    return isoUtc;
  }
  return BA_DATETIME_FORMATTER.format(parsed);
}

export function formatIsoLocalDate(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '—';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

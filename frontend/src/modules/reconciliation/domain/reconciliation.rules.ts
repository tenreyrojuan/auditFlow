import type { UserRole } from '@/modules/auth/domain/auth.types';
import type {
  AnomalySeverity,
  AnomalyStatus,
  MonetaryValue,
  ReconciliationAnomaly,
} from '@/modules/reconciliation/domain/reconciliation.types';
import {
  addUnsignedDigitStrings,
  compareSignedScaled4,
  compareUnsignedDigitStrings,
  formatExactCurrencyArs,
  formatScaled4AsCurrency,
  parseMonetaryFilterInput,
  parseSignedScaled4,
} from '@/shared/domain/monetary';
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
  OBSERVED: 'neutral',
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
  MEDIUM: 'neutral',
  HIGH: 'danger',
  CRITICAL: 'danger',
};

export const ANOMALY_SEVERITY_SORT_RANK: Record<AnomalySeverity, number> = {
  LOW: 0,
  MEDIUM: 1,
  HIGH: 2,
  CRITICAL: 3,
};

export const ANOMALY_STATUS_SORT_RANK: Record<AnomalyStatus, number> = {
  DETECTED: 0,
  IN_REVIEW: 1,
  RECONCILED: 2,
  OBSERVED: 3,
  CLOSED: 4,
};

export interface RoleQuickViewTab {
  id: 'pending' | 'all';
  label: string;
  statusFilter?: AnomalyStatus;
}

export interface ReconciliationRoleScope {
  scopeNote: string | null;
  tabs: readonly RoleQuickViewTab[];
}

export interface ReconciliationLedgerMetrics {
  inViewCount: number;
  totalCount: number | null;
  highPriorityCount: number;
  pendingClosureCount: number;
  formattedObservedAmount: string;
}

const INTEGER_FORMATTER = new Intl.NumberFormat('es-AR');

const BA_DATETIME_FORMATTER = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function isRiskSeverity(severity: AnomalySeverity): boolean {
  return severity === 'HIGH' || severity === 'CRITICAL';
}

export function canCloseAnomaly(role: UserRole): boolean {
  return role === 'SUPERVISOR' || role === 'ADMIN';
}

export function getReconciliationRoleScope(role: UserRole): ReconciliationRoleScope {
  if (canCloseAnomaly(role)) {
    return {
      scopeNote: null,
      tabs: [
        { id: 'pending', label: 'Pendientes de cierre', statusFilter: 'RECONCILED' },
        { id: 'all', label: 'Todas' },
      ],
    };
  }

  return {
    scopeNote:
      'Revisión operativa y propuesta de resolución (el cierre definitivo corresponde a supervisión)',
    tabs: [
      { id: 'pending', label: 'Pendientes de análisis', statusFilter: 'DETECTED' },
      { id: 'all', label: 'Todas' },
    ],
  };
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

export function getSingleTransitionTitle(targetStatus: AnomalyStatus): string {
  return `Avanzar a ${ANOMALY_STATUS_LABELS[targetStatus]}`;
}

export function getAnomalyPrimaryAmount(anomaly: ReconciliationAnomaly): MonetaryValue | null {
  return anomaly.varianceAmount ?? anomaly.actualAmount ?? anomaly.expectedAmount;
}

export function compareAnomalyAmounts(
  a: MonetaryValue | null | undefined,
  b: MonetaryValue | null | undefined,
): number {
  return compareSignedScaled4(parseSignedScaled4(a), parseSignedScaled4(b));
}

export function matchesMinimumAmount(
  amount: MonetaryValue | null | undefined,
  rawMinimum: string,
): boolean {
  const trimmed = rawMinimum.trim();
  if (!trimmed) {
    return true;
  }
  const minScaled = parseMonetaryFilterInput(trimmed);
  if (!minScaled) {
    return false;
  }
  const valueScaled = parseSignedScaled4(amount);
  if (!valueScaled) {
    return false;
  }
  if (minScaled.negative) {
    return compareSignedScaled4(valueScaled, minScaled) >= 0;
  }
  return compareUnsignedDigitStrings(valueScaled.digits, minScaled.digits) >= 0;
}

export function formatCountAr(value: number): string {
  return INTEGER_FORMATTER.format(value);
}

export function formatCurrencyArs(value: MonetaryValue | null | undefined): string {
  return formatExactCurrencyArs(value);
}

export function computeReconciliationMetrics(
  anomalies: readonly ReconciliationAnomaly[],
  totalElements?: number,
): ReconciliationLedgerMetrics {
  let highPriorityCount = 0;
  let pendingClosureCount = 0;
  let totalObservedScaled4 = '0';

  for (const anomaly of anomalies) {
    if (isRiskSeverity(anomaly.severity)) {
      highPriorityCount += 1;
    }
    if (anomaly.status !== 'CLOSED') {
      pendingClosureCount += 1;
    }
    const observedValue = getAnomalyPrimaryAmount(anomaly);
    const parsedObserved = parseSignedScaled4(observedValue);
    if (parsedObserved) {
      totalObservedScaled4 = addUnsignedDigitStrings(
        totalObservedScaled4,
        parsedObserved.digits,
      );
    }
  }

  return {
    inViewCount: anomalies.length,
    totalCount: typeof totalElements === 'number' ? totalElements : null,
    highPriorityCount,
    pendingClosureCount,
    formattedObservedAmount: formatScaled4AsCurrency({
      negative: false,
      digits: totalObservedScaled4,
    }),
  };
}

export function formatCuit(cuit: string | null | undefined): string {
  if (!cuit) {
    return '-';
  }
  const digits = cuit.replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 10)}-${digits.slice(10)}`;
  }
  return cuit;
}

export function formatUtcToBaDateTime(isoUtc: string | null | undefined): string {
  if (!isoUtc) {
    return '-';
  }
  const parsed = new Date(isoUtc);
  if (Number.isNaN(parsed.getTime())) {
    return isoUtc;
  }
  return BA_DATETIME_FORMATTER.format(parsed);
}

export function formatIsoLocalDate(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '-';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

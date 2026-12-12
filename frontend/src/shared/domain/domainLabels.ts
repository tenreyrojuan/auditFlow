import { formatScaled4AsCurrency, parseSignedScaled4 } from '@/shared/domain/monetary';

const RULE_CODE_LABELS: Readonly<Record<string, string>> = {
  DUPLICATE_RECORD: 'Comprobante duplicado',
  DUPLICATE_INVOICE: 'Comprobante duplicado',
  UNMATCHED_COUNTERPART: 'Sin contrapartida bancaria',
  AMOUNT_MISMATCH: 'Diferencia de importe',
  DATE_MISMATCH: 'Diferencia de fecha',
  CURRENCY_MISMATCH: 'Diferencia de moneda',
  MISSING_BANK_ENTRY: 'Movimiento bancario faltante',
  MISSING_ERP_ENTRY: 'Asiento contable faltante',
  INVALID_CUIT: 'CUIT inválido',
};

const SOURCE_TYPE_LABELS: Readonly<Record<string, string>> = {
  AFIP_PURCHASES: 'Libro IVA Compras',
  AFIP_SALES: 'Libro IVA Ventas',
  BANK_STATEMENT: 'Extracto bancario',
  ERP_LEDGER: 'Asientos contables (ERP)',
};

const AUDIT_ACTION_LABELS: Readonly<Record<string, string>> = {
  STATUS_TRANSITION: 'Cambio de estado',
  STATE_TRANSITION: 'Cambio de estado',
  STATUS_CHANGE: 'Cambio de estado',
  STATUS_UPDATED: 'Cambio de estado',
  BATCH_UPLOADED: 'Importación de lote',
  BATCH_CREATED: 'Creación de lote',
  BATCH_PROCESSED: 'Procesamiento de lote',
  BATCH_FAILED: 'Error en lote',
  RECONCILIATION_RUN: 'Ejecución de conciliación',
  RECONCILIATION_STARTED: 'Conciliación iniciada',
  RECONCILIATION_COMPLETED: 'Conciliación finalizada',
  RECONCILIATION_UPDATED: 'Conciliación actualizada',
  ANOMALY_DETECTED: 'Anomalía detectada',
  ANOMALY_REVIEWED: 'Anomalía en revisión',
  ANOMALY_RECONCILED: 'Anomalía conciliada',
  ANOMALY_OBSERVED: 'Anomalía observada',
  ANOMALY_CLOSED: 'Anomalía cerrada',
  CREATED: 'Creación',
  UPDATED: 'Actualización',
  SOFT_DELETED: 'Anulación registrada',
  EXPORTED: 'Exportación',
  LOGIN_SUCCESS: 'Inicio de sesión',
  LOGIN_FAILED: 'Acceso fallido',
  ROLE_CHANGED: 'Cambio de rol',
};

const ENTITY_TYPE_LABELS: Readonly<Record<string, string>> = {
  RECONCILIATION_ANOMALY: 'Anomalía de conciliación',
  INGESTION_BATCH: 'Lote de importación',
  UPLOAD_BATCH: 'Lote de importación',
  USER: 'Usuario',
  RECONCILIATION_RESULT: 'Resultado de conciliación',
  RECONCILIATION_CASE: 'Caso de conciliación',
  ANOMALY: 'Anomalía de conciliación',
  BANK_TRANSACTION: 'Movimiento bancario',
  ERP_TRANSACTION: 'Asiento contable (ERP)',
  TRANSACTION: 'Movimiento contable',
  AUDIT_LOG: 'Registro de auditoría',
};

const EMBEDDED_STATE_LABELS: Readonly<Record<string, string>> = {
  DETECTED: 'Detectada',
  IN_REVIEW: 'En revisión',
  RECONCILED: 'Conciliada',
  OBSERVED: 'Observada',
  CLOSED: 'Cerrada',
  PENDING: 'Pendiente',
  PROCESSING: 'Procesando',
  PROCESSED: 'Procesado',
  COMPLETED: 'Procesado',
  FAILED: 'Con errores',
  REJECTED: 'Rechazado',
};

const EMBEDDED_ENUM_LABELS: Readonly<Record<string, string>> = {
  ...SOURCE_TYPE_LABELS,
  ...RULE_CODE_LABELS,
  ...ENTITY_TYPE_LABELS,
  ...AUDIT_ACTION_LABELS,
  ...EMBEDDED_STATE_LABELS,
};

const EMBEDDED_ENUM_PATTERN = new RegExp(
  `\\b(${Object.keys(EMBEDDED_ENUM_LABELS)
    .sort((a, b) => b.length - a.length)
    .join('|')})\\b`,
  'g',
);

const ENGLISH_PHRASE_REPLACEMENTS: readonly Readonly<{ pattern: RegExp; replacement: string }>[] = [
  { pattern: /\bDuplicate record detected\b/gi, replacement: 'Comprobante duplicado detectado' },
  { pattern: /\bNo matching counterpart found\b/gi, replacement: 'No se encontró contrapartida bancaria' },
  { pattern: /\bFile already uploaded\b/gi, replacement: 'El archivo ya fue importado' },
  { pattern: /\bStatus changed from\b/gi, replacement: 'Cambio de estado de' },
  { pattern: /\bTransitioned from\b/gi, replacement: 'Pasó de' },
  { pattern: /\bReconciliation Anomaly\b/gi, replacement: 'Anomalía de conciliación' },
  { pattern: /\bUnmatched Counterpart\b/gi, replacement: 'Sin contrapartida bancaria' },
  { pattern: /\bStatus Transition\b/gi, replacement: 'Cambio de estado' },
  { pattern: /\bState Transition\b/gi, replacement: 'Cambio de estado' },
  { pattern: /\bDuplicate Record\b/gi, replacement: 'Comprobante duplicado' },
  { pattern: /\bIngestion Batch\b/gi, replacement: 'Lote de importación' },
  { pattern: /\bAmount Mismatch\b/gi, replacement: 'Diferencia de importe' },
  { pattern: /\bDate Mismatch\b/gi, replacement: 'Diferencia de fecha' },
  { pattern: /\bCurrency Mismatch\b/gi, replacement: 'Diferencia de moneda' },
  { pattern: /\bReconciliation Run\b/gi, replacement: 'Ejecución de conciliación' },
  { pattern: /\bBatch Uploaded\b/gi, replacement: 'Importación de lote' },
  { pattern: /\bAFIP Purchases\b/gi, replacement: 'Libro IVA Compras' },
  { pattern: /\bAFIP Sales\b/gi, replacement: 'Libro IVA Ventas' },
  { pattern: /\bBank Statement\b/gi, replacement: 'Extracto bancario' },
  { pattern: /\bERP Ledger\b/gi, replacement: 'Asientos contables (ERP)' },
];

const TECHNICAL_ACTOR_CODE_EXACT = /^(?:USR|USER)[-_#:\s]*(\d+)$/i;
const TECHNICAL_ACTOR_CODE_INLINE = /\b(?:USR|USER)[-_](\d+)\b/gi;

export interface ActorDisplayInput {
  actorName?: string | null;
  actorEmail?: string | null;
  actorUserId?: number | null;
}

export interface ActorDisplayResult {
  label: string;
  isEmail: boolean;
  userId: string | null;
}

function normalizeEnumKey(raw: string): string {
  return raw
    .trim()
    .replace(/[\s-]+/g, '_')
    .replace(/[^A-Za-z0-9_]/g, '')
    .toUpperCase();
}

function humanizeFallback(raw: string): string {
  const cleaned = raw.trim().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (!cleaned) {
    return '-';
  }
  const lower = cleaned.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function formatRuleCode(code: string): string {
  const key = normalizeEnumKey(code);
  return RULE_CODE_LABELS[key] ?? humanizeFallback(code);
}

export function formatSourceType(source: string): string {
  const key = normalizeEnumKey(source);
  return SOURCE_TYPE_LABELS[key] ?? humanizeFallback(source);
}

export function formatAuditAction(action: string): string {
  const key = normalizeEnumKey(action);
  return AUDIT_ACTION_LABELS[key] ?? humanizeFallback(action);
}

export function formatEntityType(entityType: string): string {
  const key = normalizeEnumKey(entityType);
  return ENTITY_TYPE_LABELS[key] ?? humanizeFallback(entityType);
}

export function formatActorDisplay({
  actorName,
  actorEmail,
  actorUserId,
}: ActorDisplayInput): ActorDisplayResult {
  const cleanName = actorName?.trim() ?? '';
  const cleanEmail = actorEmail?.trim() ?? '';
  const technicalMatch = cleanName ? TECHNICAL_ACTOR_CODE_EXACT.exec(cleanName) : null;

  if (cleanName && !technicalMatch) {
    return { label: cleanName, isEmail: false, userId: null };
  }

  if (cleanEmail) {
    return { label: cleanEmail, isEmail: true, userId: null };
  }

  const matchedUserId = technicalMatch?.[1];
  if (matchedUserId) {
    return {
      label: `Usuario #${matchedUserId}`,
      isEmail: false,
      userId: matchedUserId,
    };
  }

  if (actorUserId !== null && actorUserId !== undefined) {
    return {
      label: `Usuario #${actorUserId}`,
      isEmail: false,
      userId: String(actorUserId),
    };
  }

  return { label: 'Sistema', isEmail: false, userId: null };
}

export function humanizeBackendText(text: string): string {
  if (!text) {
    return '';
  }

  let output = text.replace(EMBEDDED_ENUM_PATTERN, (match) => EMBEDDED_ENUM_LABELS[match] ?? match);

  for (const { pattern, replacement } of ENGLISH_PHRASE_REPLACEMENTS) {
    output = output.replace(pattern, replacement);
  }

  output = output.replace(TECHNICAL_ACTOR_CODE_INLINE, (_match, id: string) => `Usuario #${id}`);

  output = output.replace(
    /\b(USD|EUR)\s+([+-]?\d+\.\d{2,4})(?!\d|\.\d|,\d)/gi,
    (match, currency: string, rawAmount: string) => {
      const parsed = parseSignedScaled4(rawAmount);
      return parsed ? formatScaled4AsCurrency(parsed, `${currency.toUpperCase()}\u00A0`) : match;
    },
  );
  output = output.replace(
    /(?<![\d.,])([+-]?\d+\.\d{2,4})\s+(USD|EUR)\b/gi,
    (match, rawAmount: string, currency: string) => {
      const parsed = parseSignedScaled4(rawAmount);
      return parsed ? formatScaled4AsCurrency(parsed, `${currency.toUpperCase()}\u00A0`) : match;
    },
  );
  output = output.replace(
    /(?:AR\$|ARS|\$)\s*([+-]?\d+\.\d{2,4})(?!\d|\.\d|,\d)/gi,
    (match, rawAmount: string) => {
      const parsed = parseSignedScaled4(rawAmount);
      return parsed ? formatScaled4AsCurrency(parsed) : match;
    },
  );
  output = output.replace(
    /(?<![\d.,])([+-]?\d+\.\d{2,4})\s*ARS\b/gi,
    (match, rawAmount: string) => {
      const parsed = parseSignedScaled4(rawAmount);
      return parsed ? formatScaled4AsCurrency(parsed) : match;
    },
  );
  output = output.replace(
    /(?<![\d.,])([+-]?\d+\.\d{3,4})(?!\d|\.\d|,\d)/g,
    (match, rawAmount: string) => {
      const parsed = parseSignedScaled4(rawAmount);
      return parsed ? formatScaled4AsCurrency(parsed) : match;
    },
  );

  return output;
}

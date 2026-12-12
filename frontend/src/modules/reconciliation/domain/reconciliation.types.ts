export type AnomalyStatus = 'DETECTED' | 'IN_REVIEW' | 'RECONCILED' | 'OBSERVED' | 'CLOSED';

export type AnomalySeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type MonetaryValue = number | string;

export interface ReconciliationAnomaly {
  id: number;
  tenantId: string;
  ruleCode: string;
  severity: AnomalySeverity;
  status: AnomalyStatus;
  primaryRecordId: number | null;
  secondaryRecordId: number | null;
  cuit: string | null;
  issueDate: string | null;
  expectedAmount: MonetaryValue | null;
  actualAmount: MonetaryValue | null;
  varianceAmount: MonetaryValue | null;
  description: string;
  resolutionNotes: string | null;
  assignedTo: number | null;
  resolvedBy: number | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReconciliationRunResponse {
  tenantId: string;
  batchId: number | null;
  executedRules: string[];
  totalFindings: number;
  newAnomaliesCreated: number;
  skippedExisting: number;
  executedAt: string;
}

export interface TransitionAnomalyInput {
  id: number;
  targetStatus: AnomalyStatus;
  resolutionNote?: string;
}

export interface AnomalyFilters {
  status?: AnomalyStatus;
  severity?: AnomalySeverity;
}

export interface FetchAnomaliesParams extends AnomalyFilters {
  tenantId?: string;
  page: number;
  size: number;
}

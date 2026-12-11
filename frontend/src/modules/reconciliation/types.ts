export type AnomalyStatus = 'DETECTED' | 'IN_REVIEW' | 'RECONCILED' | 'OBSERVED' | 'CLOSED';

export type AnomalySeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ReconciliationAnomalyItem {
  id: number;
  ruleCode: string;
  severity: AnomalySeverity;
  status: AnomalyStatus;
  cuit: string;
  issueDate: string;
  expectedAmount: string;
  actualAmount: string;
  varianceAmount: string;
  description: string;
}

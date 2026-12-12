export type UserRole = 'ANALYST' | 'SUPERVISOR' | 'ADMIN';

export interface AuthUser {
  userId: number;
  tenantId: string;
  email: string;
  role: UserRole;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  role: UserRole;
}

export interface DevAccountHint {
  email: string;
  role: UserRole;
  roleLabel: string;
}

export const DEV_ACCOUNTS: readonly DevAccountHint[] = [
  { email: 'admin@auditflow.local', role: 'ADMIN', roleLabel: 'Administrador' },
  { email: 'analyst@auditflow.local', role: 'ANALYST', roleLabel: 'Analista' },
];

export type UserRole = 'ANALYST' | 'SUPERVISOR' | 'ADMIN';

export interface AuthUser {
  userId: number;
  tenantId: string;
  email: string;
  role: UserRole;
}

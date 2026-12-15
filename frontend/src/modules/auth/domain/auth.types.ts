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
  password?: string;
  role: UserRole;
  roleLabel: string;
}

export const DEMO_ADMIN_DEFAULT_EMAIL = 'gerente.auditoria@auditflow.demo';

export const DEV_ADMIN_ACCOUNT: DevAccountHint = {
  email: 'admin@auditflow.local',
  role: 'ADMIN',
  roleLabel: 'Administrador',
};

export function resolveLoginHintAccount(env: {
  isDev: boolean;
  demoMode?: string;
  demoAdminEmail?: string;
  demoAdminPassword?: string;
}): { heading: string; isDemo: boolean; account: DevAccountHint } | null {
  if (env.demoMode?.trim().toLowerCase() === 'true') {
    const email = env.demoAdminEmail?.trim() || DEMO_ADMIN_DEFAULT_EMAIL;
    const password = env.demoAdminPassword?.trim() || undefined;
    return {
      heading: 'Acceso demo disponible',
      isDemo: true,
      account: {
        email,
        password,
        role: 'ADMIN',
        roleLabel: 'Administrador',
      },
    };
  }

  if (env.isDev) {
    return {
      heading: 'Usuario administrador (desarrollo)',
      isDemo: false,
      account: DEV_ADMIN_ACCOUNT,
    };
  }

  return null;
}

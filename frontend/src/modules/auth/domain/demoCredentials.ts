import type { LoginCredentials } from '@/modules/auth/domain/auth.types';

export interface DemoEnvConfig {
  demoEmail?: string;
  demoPassword?: string;
  demoAdminEmail?: string;
  demoAdminPassword?: string;
}

export function resolveDemoCredentials(env: DemoEnvConfig): LoginCredentials | null {
  const email = (env.demoEmail?.trim() || env.demoAdminEmail?.trim()) ?? '';
  const password =
    env.demoPassword && env.demoPassword.trim().length > 0
      ? env.demoPassword
      : env.demoAdminPassword && env.demoAdminPassword.trim().length > 0
        ? env.demoAdminPassword
        : '';

  if (email.length === 0 || password.trim().length === 0) {
    return null;
  }

  return { email, password };
}

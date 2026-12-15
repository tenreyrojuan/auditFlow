import type { LoginCredentials } from '@/modules/auth/domain/auth.types';

export function resolveDemoCredentials(
  rawEmail: string | undefined,
  rawPassword: string | undefined,
): LoginCredentials | null {
  const email = rawEmail?.trim() ?? '';
  const password = rawPassword ?? '';

  if (email.length === 0 || password.trim().length === 0) {
    return null;
  }

  return { email, password };
}

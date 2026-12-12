import type { UserRole } from '@/modules/auth/domain/auth.types';

export const DEFAULT_POST_LOGIN_PATH = '/reconciliation';

const DUMMY_ORIGIN = 'https://auditflow.invalid';
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;
const SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const ENCODED_BACKSLASH_PATTERN = /%5c/i;

interface RestrictedRouteRule {
  pathPrefix: string;
  allowedRoles: readonly UserRole[];
}

const RESTRICTED_ROUTE_RULES: readonly RestrictedRouteRule[] = [
  { pathPrefix: '/audit', allowedRoles: ['SUPERVISOR', 'ADMIN'] },
];

function isSafeInternalPath(candidate: string): boolean {
  if (candidate.length === 0 || CONTROL_CHAR_PATTERN.test(candidate)) {
    return false;
  }

  // Allow only single-leading-slash internal paths; reject protocol-relative (//) and backslashes (\)
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.includes('\\')) {
    return false;
  }

  if (SCHEME_PATTERN.test(candidate) || ENCODED_BACKSLASH_PATTERN.test(candidate)) {
    return false;
  }

  try {
    const resolved = new URL(candidate, DUMMY_ORIGIN);
    if (resolved.origin !== DUMMY_ORIGIN) {
      return false;
    }
    if (SCHEME_PATTERN.test(resolved.pathname.slice(1))) {
      return false;
    }
  } catch {
    return false;
  }

  return true;
}

function isLoginPath(path: string): boolean {
  const pathname = path.split(/[?#]/, 1)[0] ?? path;
  return pathname === '/login' || pathname.startsWith('/login/');
}

function isPathAllowedForRole(path: string, role?: UserRole): boolean {
  const pathname = path.split(/[?#]/, 1)[0] ?? path;
  const matchingRule = RESTRICTED_ROUTE_RULES.find(
    (rule) => pathname === rule.pathPrefix || pathname.startsWith(`${rule.pathPrefix}/`),
  );

  if (!matchingRule) {
    return true;
  }

  return role !== undefined && matchingRule.allowedRoles.includes(role);
}

export function resolvePostLoginRedirect(locationState: unknown, role?: UserRole): string {
  if (typeof locationState !== 'object' || locationState === null || !('from' in locationState)) {
    return DEFAULT_POST_LOGIN_PATH;
  }

  const { from } = locationState;
  if (
    typeof from !== 'string' ||
    !isSafeInternalPath(from) ||
    isLoginPath(from) ||
    !isPathAllowedForRole(from, role)
  ) {
    return DEFAULT_POST_LOGIN_PATH;
  }

  return from;
}

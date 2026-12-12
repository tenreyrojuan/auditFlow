import type { UserRole } from '@/modules/auth/domain/auth.types';

export const DEFAULT_POST_LOGIN_PATH = '/reconciliation';

interface RestrictedRouteRule {
  pathPrefix: string;
  allowedRoles: readonly UserRole[];
}

const RESTRICTED_ROUTE_RULES: readonly RestrictedRouteRule[] = [
  { pathPrefix: '/audit', allowedRoles: ['SUPERVISOR', 'ADMIN'] },
];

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
    !from.startsWith('/') ||
    from.startsWith('//') ||
    from === '/login' ||
    from.startsWith('/login?') ||
    !isPathAllowedForRole(from, role)
  ) {
    return DEFAULT_POST_LOGIN_PATH;
  }

  return from;
}

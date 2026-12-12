export const DEFAULT_POST_LOGIN_PATH = '/reconciliation';

export function resolvePostLoginRedirect(locationState: unknown): string {
  if (typeof locationState !== 'object' || locationState === null || !('from' in locationState)) {
    return DEFAULT_POST_LOGIN_PATH;
  }

  const { from } = locationState;
  if (
    typeof from !== 'string' ||
    !from.startsWith('/') ||
    from.startsWith('//') ||
    from === '/login' ||
    from.startsWith('/login?')
  ) {
    return DEFAULT_POST_LOGIN_PATH;
  }

  return from;
}

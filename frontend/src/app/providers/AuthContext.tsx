import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { fetchCurrentUser, loginRequest } from '@/modules/auth/api/authApi';
import type {
  AuthUser,
  LoginCredentials,
  UserRole,
} from '@/modules/auth/domain/auth.types';
import {
  AUTH_FORBIDDEN_EVENT,
  AUTH_UNAUTHORIZED_EVENT,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '@/shared/api/httpClient';
import type { ApiError } from '@/shared/types/problemDetail';

export interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  forbiddenNotice: string | null;
  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  logout: () => void;
  hasRole: (...roles: UserRole[]) => boolean;
  clearForbiddenNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  onLogout?: () => void;
}

/**
 * Context API is strictly restricted to session/role state and static UI preferences.
 * Never store backend financial datasets in Context — use TanStack Query instead.
 */
export function AuthProvider({ children, onLogout }: AuthProviderProps) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()));
  const [forbiddenNotice, setForbiddenNotice] = useState<string | null>(null);

  const clearSessionState = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    setForbiddenNotice(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    const storedToken = getStoredToken();
    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    fetchCurrentUser()
      .then((authenticatedUser) => {
        if (cancelled) {
          return;
        }
        setToken(storedToken);
        setUser(authenticatedUser);
        setForbiddenNotice(null);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        clearStoredToken();
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials: LoginCredentials): Promise<AuthUser> => {
    const loginResponse = await loginRequest(credentials);
    setStoredToken(loginResponse.accessToken);
    setToken(loginResponse.accessToken);

    try {
      const authenticatedUser = await fetchCurrentUser();
      setUser(authenticatedUser);
      setForbiddenNotice(null);
      return authenticatedUser;
    } catch (error) {
      clearStoredToken();
      setToken(null);
      setUser(null);
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    onLogout?.();
    clearSessionState();
  }, [clearSessionState, onLogout]);

  const clearForbiddenNotice = useCallback(() => {
    setForbiddenNotice(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSessionState();
    };
    const handleForbidden = (event: Event) => {
      const customEvent = event as CustomEvent<ApiError | undefined>;
      setForbiddenNotice(
        customEvent.detail?.detail ?? 'No tiene permisos suficientes para realizar esta acción.',
      );
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    window.addEventListener(AUTH_FORBIDDEN_EVENT, handleForbidden);

    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
      window.removeEventListener(AUTH_FORBIDDEN_EVENT, handleForbidden);
    };
  }, [clearSessionState]);

  const hasRole = useCallback(
    (...roles: UserRole[]) => (user ? roles.includes(user.role) : false),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      forbiddenNotice,
      login,
      logout,
      hasRole,
      clearForbiddenNotice,
    }),
    [user, token, isLoading, forbiddenNotice, login, logout, hasRole, clearForbiddenNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

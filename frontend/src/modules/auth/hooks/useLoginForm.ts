import { type FormEvent, useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import type { LoginCredentials } from '@/modules/auth/domain/auth.types';
import { resolveDemoCredentials } from '@/modules/auth/domain/demoCredentials';
import { resolvePostLoginRedirect } from '@/modules/auth/domain/redirect';
import { isApiError, parseProblemDetail } from '@/shared/types/problemDetail';

type LoginSubmitMode = 'credentials' | 'demo' | null;

const DEMO_CREDENTIALS = resolveDemoCredentials({
  demoEmail: import.meta.env.VITE_DEMO_EMAIL,
  demoPassword: import.meta.env.VITE_DEMO_PASSWORD,
  demoAdminEmail: import.meta.env.VITE_DEMO_ADMIN_EMAIL,
  demoAdminPassword: import.meta.env.VITE_DEMO_ADMIN_PASSWORD,
});

export interface UseLoginFormResult {
  email: string;
  password: string;
  showPassword: boolean;
  isSubmitting: boolean;
  isSubmittingDemo: boolean;
  hasDemoAccess: boolean;
  demoEmail: string | null;
  errorMessage: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  redirectTo: string;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  toggleShowPassword: () => void;
  selectDevAccount: (accountEmail: string, accountPassword?: string) => void;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  handleDemoLogin: () => Promise<void>;
}

export function useLoginForm(): UseLoginFormResult {
  const { user, isAuthenticated, isLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = resolvePostLoginRedirect(location.state, user?.role);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submittingMode, setSubmittingMode] = useState<LoginSubmitMode>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isSubmitting = submittingMode !== null;
  const isSubmittingDemo = submittingMode === 'demo';

  const toggleShowPassword = useCallback(() => {
    setShowPassword((previous) => !previous);
  }, []);

  const selectDevAccount = useCallback((accountEmail: string, accountPassword?: string) => {
    setEmail(accountEmail);
    if (accountPassword !== undefined) {
      setPassword(accountPassword);
    }
    setErrorMessage(null);
  }, []);

  const executeLogin = useCallback(
    async (credentials: LoginCredentials, mode: Exclude<LoginSubmitMode, null>) => {
      setErrorMessage(null);
      setSubmittingMode(mode);

      try {
        const authenticatedUser = await login(credentials);
        const targetPath = resolvePostLoginRedirect(location.state, authenticatedUser.role);
        navigate(targetPath, { replace: true });
      } catch (error) {
        const apiError = isApiError(error) ? error : parseProblemDetail(error);
        if (apiError.status === 401) {
          setErrorMessage(
            apiError.detail ||
              'Credenciales inválidas. Verificá tu correo electrónico y contraseña.',
          );
        } else {
          setErrorMessage(apiError.detail || apiError.title || 'No se pudo iniciar sesión.');
        }
      } finally {
        setSubmittingMode(null);
      }
    },
    [login, navigate, location.state],
  );

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (isSubmitting) {
        return;
      }

      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        setErrorMessage('Ingresá tu correo electrónico y contraseña.');
        return;
      }

      await executeLogin({ email: trimmedEmail, password }, 'credentials');
    },
    [email, password, isSubmitting, executeLogin],
  );

  const handleDemoLogin = useCallback(async () => {
    if (!DEMO_CREDENTIALS || isSubmitting) {
      return;
    }

    setEmail(DEMO_CREDENTIALS.email);
    setPassword(DEMO_CREDENTIALS.password);
    await executeLogin(DEMO_CREDENTIALS, 'demo');
  }, [isSubmitting, executeLogin]);

  return {
    email,
    password,
    showPassword,
    isSubmitting,
    isSubmittingDemo,
    hasDemoAccess: DEMO_CREDENTIALS !== null,
    demoEmail: DEMO_CREDENTIALS?.email ?? null,
    errorMessage,
    isAuthenticated,
    isLoading,
    redirectTo,
    setEmail,
    setPassword,
    toggleShowPassword,
    selectDevAccount,
    handleSubmit,
    handleDemoLogin,
  };
}

import { type FormEvent, useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { resolvePostLoginRedirect } from '@/modules/auth/domain/redirect';
import { isApiError, parseProblemDetail } from '@/shared/types/problemDetail';

export interface UseLoginFormResult {
  email: string;
  password: string;
  showPassword: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  redirectTo: string;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  toggleShowPassword: () => void;
  selectDevAccount: (accountEmail: string) => void;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}

export function useLoginForm(): UseLoginFormResult {
  const { isAuthenticated, isLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = resolvePostLoginRedirect(location.state);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggleShowPassword = useCallback(() => {
    setShowPassword((previous) => !previous);
  }, []);

  const selectDevAccount = useCallback((accountEmail: string) => {
    setEmail(accountEmail);
    setErrorMessage(null);
  }, []);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        setErrorMessage('Ingresá tu correo electrónico y contraseña.');
        return;
      }

      setErrorMessage(null);
      setIsSubmitting(true);

      try {
        await login({ email: trimmedEmail, password });
        navigate(redirectTo, { replace: true });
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
        setIsSubmitting(false);
      }
    },
    [email, password, login, navigate, redirectTo],
  );

  return {
    email,
    password,
    showPassword,
    isSubmitting,
    errorMessage,
    isAuthenticated,
    isLoading,
    redirectTo,
    setEmail,
    setPassword,
    toggleShowPassword,
    selectDevAccount,
    handleSubmit,
  };
}

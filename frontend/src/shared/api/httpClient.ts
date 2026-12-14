import axios from 'axios';
import { type ApiError, parseProblemDetail } from '@/shared/types/problemDetail';

export const AUTH_TOKEN_STORAGE_KEY = 'auditflow_access_token';
export const AUTH_UNAUTHORIZED_EVENT = 'auditflow:unauthorized';
export const AUTH_FORBIDDEN_EVENT = 'auditflow:forbidden';

const LOGIN_ENDPOINT_PATH = '/api/v1/auth/login';

export function getStoredToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
}

const resolvedBaseUrl =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : '');

export const httpClient = axios.create({
  baseURL: resolvedBaseUrl,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 30_000,
});

httpClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = parseProblemDetail(error);
    const requestUrl = axios.isAxiosError(error) ? (error.config?.url ?? '') : '';
    const isLoginRequest = requestUrl.includes(LOGIN_ENDPOINT_PATH);

    if (apiError.status === 401 && !isLoginRequest) {
      clearStoredToken();
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));

      if (window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    } else if (apiError.status === 403) {
      window.dispatchEvent(
        new CustomEvent<ApiError>(AUTH_FORBIDDEN_EVENT, {
          detail: apiError,
        }),
      );
    }

    return Promise.reject(apiError);
  },
);

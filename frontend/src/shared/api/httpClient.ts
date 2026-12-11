import axios, { AxiosError } from 'axios';
import type { ProblemDetail } from '@/shared/types/problemDetail';

export const AUTH_TOKEN_STORAGE_KEY = 'auditflow_access_token';
export const AUTH_UNAUTHORIZED_EVENT = 'auditflow:unauthorized';
export const AUTH_FORBIDDEN_EVENT = 'auditflow:forbidden';

export const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 30_000,
});

httpClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ProblemDetail>) => {
    const status = error.response?.status;

    if (status === 401) {
      sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
    } else if (status === 403) {
      window.dispatchEvent(
        new CustomEvent<ProblemDetail | undefined>(AUTH_FORBIDDEN_EVENT, {
          detail: error.response?.data,
        }),
      );
    }

    return Promise.reject(error);
  },
);

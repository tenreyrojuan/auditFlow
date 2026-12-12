import type {
  AuthUser,
  LoginCredentials,
  LoginResponse,
} from '@/modules/auth/domain/auth.types';
import { httpClient } from '@/shared/api/httpClient';

export async function loginRequest(credentials: LoginCredentials): Promise<LoginResponse> {
  const { data } = await httpClient.post<LoginResponse>('/api/v1/auth/login', credentials);
  return data;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const { data } = await httpClient.get<AuthUser>('/api/v1/auth/me');
  return data;
}

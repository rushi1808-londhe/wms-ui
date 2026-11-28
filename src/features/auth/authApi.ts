import { api, tokenStore } from '../../services/http';
import type { UserDetail } from '../../types/api';

export async function login(username: string, password: string): Promise<void> {
  const tokens = await api<{ access: string; refresh: string }>('/auth/login/', {
    method: 'POST', body: { username, password }, auth: false,
  });
  tokenStore.set(tokens.access, tokens.refresh);
}

export const fetchMe = () => api<UserDetail>('/auth/me/');

export async function logout(): Promise<void> {
  const refresh = tokenStore.refresh();
  try {
    if (refresh) await api<void>('/auth/logout/', { method: 'POST', body: { refresh } });
  } finally {
    tokenStore.clear();
  }
}

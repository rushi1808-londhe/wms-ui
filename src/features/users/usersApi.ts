import { api } from '../../services/http';
import type { ListQuery, Paged, RoleBrief, User, UserDetail } from '../../types/api';

export interface UserQuery extends ListQuery { role_id?: number | null }
export interface UserInput {
  email: string;
  first_name: string;
  last_name: string;
  password?: string;
  role_ids?: number[];
}

export const listUsers = (query: UserQuery) => api<Paged<User>>('/users/', { query: { ...query } });
export const getUser = (id: number) => api<UserDetail>(`/users/${id}/`);
export const createUser = (input: UserInput & { username: string; password: string }) =>
  api<User>('/users/', { method: 'POST', body: input });
export const updateUser = (id: number, input: Partial<UserInput>) =>
  api<User>(`/users/${id}/`, { method: 'PATCH', body: input });
export const setUserActive = (id: number, active: boolean) =>
  api<User>(`/users/${id}/${active ? 'activate' : 'deactivate'}/`, { method: 'PATCH' });
export const assignUserRole = (id: number, roleId: number) =>
  api<RoleBrief[]>(`/users/${id}/roles/`, { method: 'POST', body: { role_id: roleId } });
export const removeUserRole = (id: number, roleId: number) =>
  api<void>(`/users/${id}/roles/${roleId}/`, { method: 'DELETE' });

import { api } from '../../services/http';
import type { AssignedPermission, ListQuery, Paged, Role } from '../../types/api';

export interface RoleQuery extends ListQuery { is_system?: boolean | null }
export interface RoleInput { code?: string; name: string; description: string }

export const listRoles = (query: RoleQuery) => api<Paged<Role>>('/roles/', { query: { ...query } });
export const getRole = (id: number) => api<Role>(`/roles/${id}/`);
export const createRole = (input: RoleInput) => api<Role>('/roles/', { method: 'POST', body: input });
export const updateRole = (id: number, input: RoleInput) =>
  api<Role>(`/roles/${id}/`, { method: 'PATCH', body: { name: input.name, description: input.description } });
export const setRoleActive = (id: number, active: boolean) =>
  api<Role>(`/roles/${id}/${active ? 'activate' : 'deactivate'}/`, { method: 'PATCH' });
export const getRolePermissions = (id: number) => api<AssignedPermission[]>(`/roles/${id}/permissions/`);
export const replaceRolePermissions = (id: number, permissionIds: number[]) =>
  api<AssignedPermission[]>(`/roles/${id}/permissions/`, { method: 'PUT', body: { permission_ids: permissionIds } });

/** Active roles for pickers. Role catalogues are small; one page of 100 covers them. */
export const listActiveRoles = () => listRoles({ is_active: true, page_size: 100 }).then((page) => page.results);

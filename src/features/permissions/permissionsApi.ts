import { api } from '../../services/http';
import type { ListQuery, Paged, Permission } from '../../types/api';

export interface PermissionQuery extends ListQuery { module_id?: number | null }
export interface PermissionInput { module_id: number; code?: string; name: string; description: string }

export const listPermissions = (query: PermissionQuery) =>
  api<Paged<Permission>>('/permissions/', { query: { ...query } });
export const createPermission = (input: PermissionInput) =>
  api<Permission>('/permissions/', { method: 'POST', body: input });
export const updatePermission = (id: number, input: Partial<PermissionInput> & { is_active?: boolean }) =>
  api<Permission>(`/permissions/${id}/`, {
    method: 'PATCH',
    body: { module_id: input.module_id, name: input.name, description: input.description, is_active: input.is_active },
  });

/** The whole catalogue, page by page (the API caps a page at 100). */
export async function allPermissions(): Promise<Permission[]> {
  const result: Permission[] = [];
  for (let page = 1; ; page++) {
    const data = await listPermissions({ page, page_size: 100 });
    result.push(...data.results);
    if (result.length >= data.count || data.results.length === 0) return result;
  }
}

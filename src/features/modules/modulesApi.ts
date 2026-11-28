import { api } from '../../services/http';
import type { ListQuery, Module, Paged } from '../../types/api';

export interface ModuleInput { code?: string; name: string; description: string }

export const listModules = (query: ListQuery) => api<Paged<Module>>('/modules/', { query: { ...query } });
export const createModule = (input: ModuleInput) => api<Module>('/modules/', { method: 'POST', body: input });
export const updateModule = (id: number, input: Partial<ModuleInput> & { is_active?: boolean }) =>
  api<Module>(`/modules/${id}/`, { method: 'PATCH', body: { name: input.name, description: input.description, is_active: input.is_active } });
export const allModules = () => listModules({ page_size: 100 }).then((page) => page.results);

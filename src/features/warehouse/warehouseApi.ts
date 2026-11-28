import { api } from '../../services/http';
import type { Dashboard, ListQuery, Paged, Pallet, Shuttle, WarehouseMap } from '../../types/api';

export interface LoadInput {
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
}

export const getMap = (quiet = false) => api<WarehouseMap>('/warehouse/map/', { quiet });
export const loadPallet = (input: LoadInput) => api<Pallet>('/pallets/load/', { method: 'POST', body: input });
/** pallet_id is the pallet the user saw, so a stale screen cannot unload a newer pallet. */
export const unloadPallet = (locationCode: string, palletId: number) =>
  api<Pallet>('/pallets/unload/', { method: 'POST', body: { location_code: locationCode, pallet_id: palletId } });
export const listPallets = (query: ListQuery & { status?: 'stored' | 'unloaded' | 'all' }) =>
  api<Paged<Pallet>>('/pallets/', { query: { ...query } });
export const listShuttles = (quiet = false) => api<Shuttle[]>('/shuttles/', { quiet });
export const getDashboard = (quiet = false) => api<Dashboard>('/dashboard/', { quiet });

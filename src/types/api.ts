/** Types mirroring the backend contract in wms-api/iam/serializers.py. */

export interface Paged<T> {
  count: number;
  page: number;
  page_size: number;
  results: T[];
}

export interface ListQuery {
  page?: number;
  page_size?: number;
  search?: string;
  is_active?: boolean | null;
}

export interface Audit {
  created_at: string;
  created_by: number | null;
  updated_at: string;
  updated_by: number | null;
}

export interface RoleBrief {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
  is_system: boolean;
}

export interface EffectivePermission {
  code: string;
  name: string;
  module_code: string;
  module_name: string;
}

export interface User extends Audit {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  last_login: string | null;
  date_joined: string;
  roles: RoleBrief[];
}

export interface UserDetail extends User {
  permissions: EffectivePermission[];
}

export interface Role extends Audit {
  id: number;
  code: string;
  name: string;
  description: string;
  is_system: boolean;
  is_active: boolean;
  user_count: number;
  permission_count: number;
}

export interface Module extends Audit {
  id: number;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  permission_count: number;
}

export interface Permission extends Audit {
  id: number;
  module_id: number;
  module_code: string;
  module_name: string;
  module_is_active: boolean;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
}

export interface AssignedPermission {
  id: number;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  module_id: number;
  module_code: string;
  module_name: string;
  module_is_active: boolean;
}

// --- Warehouse (wms-api/warehouse/serializers.py) ------------------------------------------------

export type CellStatus = 'free' | 'occupied' | 'transfer';

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  loaded_at: string;
  loaded_by: number | null;
  loaded_by_username: string | null;
  unloaded_at: string | null;
  unloaded_by: number | null;
  unloaded_by_username: string | null;
}

export interface MapCell {
  code: string;
  column: string;
  row: number;
  status: CellStatus;
  pallet: Pallet | null;
}

export interface OccupancySummary {
  storage_locations: number;
  occupied: number;
  free: number;
  occupancy_percent: number;
  capacity_alert: boolean;
}

export interface WarehouseMap {
  columns: string[];
  rows: number[];
  cells: MapCell[];
  summary: OccupancySummary;
}

export interface HistoryPoint { date: string; occupied: number; free: number }
export interface Dashboard { summary: OccupancySummary; history: HistoryPoint[] }

export interface Shuttle {
  id: number;
  identifier: string;
  status: 'idle' | 'moving' | 'charging' | 'maintenance' | 'offline';
  battery_percent: number;
  updated_at: string;
}

export type CellState = 'free' | 'occupied' | 'transfer';

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location: string;
  loaded_at: string;
  loaded_by: string;
  unloaded_at: string | null;
}

export interface Cell {
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  state: CellState;
  pallet: Pallet | null;
}

export interface ShuttleInfo {
  identifier: string;
  status: string;
  battery_percent: number;
}

export interface HistoryPoint {
  date: string; // YYYY-MM-DD, Asia/Kolkata day
  occupied: number;
  free: number;
}

export interface DashboardData {
  generated_at: string;
  total_storage: number;
  occupied: number;
  free: number;
  utilisation_percent: number;
  history: HistoryPoint[];
  in_stock_pallets: Pallet[];
  recently_unloaded: Pallet[];
}

export interface ManagedUser {
  id: number;
  username: string;
  role: 'admin' | 'auditor' | 'technician';
  is_active: boolean;
  date_joined: string;
  last_login: string | null;
}
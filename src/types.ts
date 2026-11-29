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
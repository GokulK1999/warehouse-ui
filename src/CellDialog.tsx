import { useState } from 'react';
import { api, ApiError } from './api';
import Dialog from './Dialog';
import type { Cell, Pallet } from './types';

interface Props {
  cell: Cell;
  canOperate: boolean;
  onClose: () => void;
  onLoad: (code: string) => void;
  onDone: (message: string) => void;
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function CellDialog({ cell, canOperate, onClose, onLoad, onDone }: Props) {
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const p = cell.pallet;

  async function unload() {
    setBusy(true);
    setError('');
    try {
      const pallet = await api<Pallet>(`/api/locations/${cell.code}/unload/`, { method: 'POST' });
      onDone(`Pallet ${pallet.pallet_number} unloaded from ${cell.code} and returned to A1.`);
    } catch (err) {
      setConfirming(false);
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Location ${cell.code}`} onClose={onClose}>
      {cell.state === 'transfer' && (
        <p>A1 is the transfer point. Pallets enter and leave the warehouse here; it cannot store a pallet.</p>
      )}

      {cell.state === 'free' && (
        <>
          <p>This location is free.</p>
          {canOperate && <button type="button" onClick={() => onLoad(cell.code)}>Load a pallet here</button>}
        </>
      )}

      {cell.state === 'occupied' && p && (
        <>
          <dl className="details">
            <dt>Pallet number</dt><dd>{p.pallet_number}</dd>
            <dt>Barcode</dt><dd>{p.barcode}</dd>
            <dt>Item</dt><dd>{p.item_name}</dd>
            <dt>Quantity</dt><dd>{p.quantity}</dd>
            <dt>Loaded</dt><dd>{fmt(p.loaded_at)} by {p.loaded_by}</dd>
          </dl>
          {canOperate && !confirming && (
            <button type="button" className="danger" onClick={() => setConfirming(true)}>Unload</button>
          )}
          {canOperate && confirming && (
            <div className="confirm">
              <p>Unload pallet {p.pallet_number}? It will leave warehouse stock.</p>
              <div className="actions">
                <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep</button>
                <button type="button" className="danger" disabled={busy} onClick={unload}>
                  {busy ? 'Unloading…' : 'Confirm unload'}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {error && <p role="alert" className="error">{error}</p>}
    </Dialog>
  );
}
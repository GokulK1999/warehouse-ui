import { useState, type FormEvent } from 'react';
import { api, ApiError } from './api';
import Dialog from './Dialog';
import type { Cell, Pallet } from './types';

interface Props {
  cells: Cell[];
  presetLocation?: string;
  onClose: () => void;
  onDone: (message: string) => void;
}

export default function LoadDialog({ cells, presetLocation = '', onClose, onDone }: Props) {
  const [form, setForm] = useState({
    pallet_number: '', barcode: '', item_name: '', quantity: '1', location: presetLocation,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // Offer only free storage locations; the server still re-checks everything.
  const freeCells = cells.filter((c) => c.state === 'free');

  function set(name: string, value: string) {
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setFormError('');

    const qty = Number(form.quantity);
    if (!/^\d+$/.test(form.quantity.trim()) || qty < 1) {
      setErrors({ quantity: 'Quantity must be a whole number of at least 1.' });
      return;
    }
    if (!form.location) {
      setErrors({ location: 'Choose a destination location.' });
      return;
    }

    setBusy(true);
    try {
      const pallet = await api<Pallet>('/api/pallets/load/', {
        method: 'POST',
        body: {
          pallet_number: form.pallet_number, barcode: form.barcode,
          item_name: form.item_name, quantity: qty, location: form.location,
        },
      });
      onDone(`Pallet ${pallet.pallet_number} loaded to ${pallet.location}.`);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        // Show a general message when no field is named (or as a summary line).
        setFormError(err.message);
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  const field = (name: keyof typeof form, label: string, extra: Record<string, unknown> = {}) => (
    <>
      <label htmlFor={`load-${name}`}>{label}</label>
      <input id={`load-${name}`} value={form[name]} onChange={(e) => set(name, e.target.value)}
        aria-invalid={errors[name] ? true : undefined} required {...extra} />
      {errors[name] && <p className="field-error">{errors[name]}</p>}
    </>
  );

  return (
    <Dialog title="Load pallet" onClose={onClose}>
      <form onSubmit={submit}>
        {field('pallet_number', 'Pallet number', { maxLength: 50 })}
        {field('barcode', 'Barcode', { maxLength: 100 })}
        {field('item_name', 'Item / product name', { maxLength: 200 })}
        {field('quantity', 'Quantity', { inputMode: 'numeric' })}

        <label htmlFor="load-location">Destination location</label>
        <select id="load-location" value={form.location} onChange={(e) => set('location', e.target.value)}
          aria-invalid={errors.location ? true : undefined} required>
          <option value="">Select a free location…</option>
          {freeCells.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
        </select>
        {errors.location && <p className="field-error">{errors.location}</p>}
        {freeCells.length === 0 && <p className="hint">The warehouse is full: no free locations.</p>}

        {formError && <p role="alert" className="error">{formError}</p>}
        <div className="actions">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button type="submit" disabled={busy}>{busy ? 'Loading…' : 'Load pallet'}</button>
        </div>
      </form>
    </Dialog>
  );
}
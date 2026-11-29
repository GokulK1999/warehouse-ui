import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api';
import CellDialog from './CellDialog';
import LoadDialog from './LoadDialog';
import type { Cell } from './types';

const POLL_MS = 3000;
const COLUMNS = ['A', 'B', 'C', 'D', 'E'];

const SYMBOL = { free: '○', occupied: '●', transfer: '⇄' } as const;
const LABEL = { free: 'Free', occupied: 'Occupied', transfer: 'Transfer' } as const;

type Modal =
  | { kind: 'none' }
  | { kind: 'cell'; code: string }
  | { kind: 'load'; preset: string };

export default function WarehouseMap({ canOperate }: { canOperate: boolean }) {
  const [cells, setCells] = useState<Cell[] | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [modal, setModal] = useState<Modal>({ kind: 'none' });
  const [updated, setUpdated] = useState<Date | null>(null);
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const data = await api<Cell[]>('/api/locations/');
      if (id !== requestId.current) return; // a newer request already started: ignore this one
      setCells(data);
      setUpdated(new Date());
      setError('');
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err instanceof ApiError ? err.message : 'Could not refresh the map.');
    }
  }, []);

  useEffect(() => {
    refresh();
    let timer: number | undefined;
    const start = () => { timer = window.setInterval(refresh, POLL_MS); };
    const stop = () => { window.clearInterval(timer); timer = undefined; };
    const onVisibility = () => {
      if (document.hidden) stop();
      else { refresh(); if (timer === undefined) start(); }
    };
    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => { stop(); document.removeEventListener('visibilitychange', onVisibility); };
  }, [refresh]);

  function done(msg: string) {
    setModal({ kind: 'none' });
    setMessage(msg);
    refresh();
  }

  if (!cells) {
    return error ? <p role="alert" className="error">{error}</p> : <p className="center">Loading map…</p>;
  }

  const byCode = new Map(cells.map((c) => [c.code, c]));
  const storage = cells.filter((c) => !c.is_transfer_point);
  const occupied = storage.filter((c) => c.state === 'occupied').length;
  const openCell = modal.kind === 'cell' ? byCode.get(modal.code) : undefined;

  return (
    <section>
      <div className="map-head">
        <h1>Warehouse map</h1>
        <span data-testid="occupancy-summary">
          {occupied} occupied / {storage.length - occupied} free
        </span>
        {canOperate && (
          <button type="button" onClick={() => setModal({ kind: 'load', preset: '' })}>Load pallet</button>
        )}
      </div>

      {message && (
        <p role="status" className="success" data-testid="status-message">
          {message} <button type="button" className="link" onClick={() => setMessage('')}>Dismiss</button>
        </p>
      )}
      {error && <p role="alert" className="error">Connection problem: {error} Showing last known state.</p>}

      <ul className="legend" aria-label="Legend">
        <li><span className="swatch free" />○ Free</li>
        <li><span className="swatch occupied" />● Occupied</li>
        <li><span className="swatch transfer" />⇄ A1 transfer point</li>
      </ul>

      <div className="grid" role="group" aria-label="Warehouse floor, columns A to E, rows 1 to 5">
        {[1, 2, 3, 4, 5].flatMap((row) =>
          COLUMNS.map((col) => {
            const cell = byCode.get(`${col}${row}`);
            if (!cell) return <div key={`${col}${row}`} className="cell missing">?</div>;
            return (
              <button
                key={cell.code}
                type="button"
                className={`cell ${cell.state}`}
                data-testid={`cell-${cell.code}`}
                data-state={cell.state}
                aria-label={`${cell.code}, ${LABEL[cell.state]}${cell.pallet ? `, pallet ${cell.pallet.pallet_number}` : ''}`}
                onClick={() => setModal({ kind: 'cell', code: cell.code })}
              >
                <span className="code">{cell.code}</span>
                <span className="state">{SYMBOL[cell.state]} {LABEL[cell.state]}</span>
                {cell.pallet && <span className="pn">{cell.pallet.pallet_number}</span>}
              </button>
            );
          }),
        )}
      </div>
      <p className="hint">
        Updates every 3 seconds{updated ? ` · last updated ${updated.toLocaleTimeString()}` : ''}.
      </p>

      {openCell && (
        <CellDialog
          cell={openCell}
          canOperate={canOperate}
          onClose={() => setModal({ kind: 'none' })}
          onLoad={(code) => setModal({ kind: 'load', preset: code })}
          onDone={done}
        />
      )}
      {modal.kind === 'load' && (
        <LoadDialog cells={cells} presetLocation={modal.preset}
          onClose={() => setModal({ kind: 'none' })} onDone={done} />
      )}
    </section>
  );
}
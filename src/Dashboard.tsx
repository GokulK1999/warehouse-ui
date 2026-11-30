import OccupancyChart from './OccupancyChart';
import { usePolling } from './usePolling';
import type { DashboardData, Pallet } from './types';

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

function Stat({ label, value, testId, tone, percent }: {
  label: string; value: string | number; testId: string; tone: string; percent?: number;
}) {
  return (
    <div className={`stat card tone-${tone}`}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value" data-testid={testId}>{value}</strong>
      {percent !== undefined && (
        <div className="meter" aria-hidden="true"><div style={{ width: `${Math.min(100, percent)}%` }} /></div>
      )}
    </div>
  );
}

function PalletTable({ rows, showUnloaded, testId }: { rows: Pallet[]; showUnloaded?: boolean; testId: string }) {
  if (rows.length === 0) return <p className="hint">None.</p>;
  return (
    <div className="table-wrap">
      <table data-testid={testId}>
        <thead>
          <tr>
            <th>Location</th><th>Pallet</th>
            {!showUnloaded && <th>Barcode</th>}
            <th>Item</th><th className="num">Qty</th>
            <th>{showUnloaded ? 'Unloaded' : 'Loaded'}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td><strong>{p.location}</strong></td>
              <td>{p.pallet_number}</td>
              {!showUnloaded && <td>{p.barcode}</td>}
              <td>{p.item_name}</td>
              <td className="num">{p.quantity}</td>
              <td>{showUnloaded && p.unloaded_at ? fmt(p.unloaded_at) : fmt(p.loaded_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  const { data, error, updated } = usePolling<DashboardData>('/api/dashboard/', 5000);

  if (!data) {
    return error ? <p role="alert" className="error">{error}</p> : <p className="center">Loading dashboard…</p>;
  }

  return (
    <section>
      <div className="map-head"><h1>Auditor dashboard</h1></div>
      {error && <p role="alert" className="error">Connection problem: {error} Showing last known values.</p>}

      <div className="stats">
        <Stat label="Occupied" value={data.occupied} testId="stat-occupied" tone="red" />
        <Stat label="Free" value={data.free} testId="stat-free" tone="green" />
        <Stat label="Storage locations" value={data.total_storage} testId="stat-total" tone="blue" />
        <Stat label="Utilisation" value={`${data.utilisation_percent}%`} testId="stat-utilisation"
          tone="violet" percent={data.utilisation_percent} />
      </div>

      <div className="card section">
        <h2>Occupancy, last 7 days</h2>
        <OccupancyChart history={data.history} />
        <p className="hint">
          Each bar is one day (Asia/Kolkata). It shows how many of the {data.total_storage} storage locations
          were occupied at the end of that day (23:59:59), worked out from each pallet's load and unload times.
          Today's bar is as of now. A1 is the transfer point and is not counted.
          {updated ? ` Last updated ${updated.toLocaleTimeString()}.` : ''}
        </p>
      </div>

      <div className="card section">
        <h2>Pallets in stock ({data.in_stock_pallets.length})</h2>
        <PalletTable rows={data.in_stock_pallets} testId="in-stock-table" />
      </div>

      <div className="card section">
        <h2>Recently unloaded</h2>
        <PalletTable rows={data.recently_unloaded} showUnloaded testId="unloaded-table" />
      </div>
    </section>
  );
}
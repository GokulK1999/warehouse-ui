import { usePolling } from './usePolling';
import type { ShuttleInfo } from './types';

export default function ShuttlePage() {
  const { data, error, updated } = usePolling<ShuttleInfo>('/api/shuttle/', 5000);

  if (!data) {
    return error ? <p role="alert" className="error">{error}</p> : <p className="center">Loading shuttle…</p>;
  }

  const battery = Math.max(0, Math.min(100, data.battery_percent));

  return (
    <section>
      <div className="map-head"><h1>Shuttle status</h1></div>
      {error && <p role="alert" className="error">Connection problem: {error} Showing last known values.</p>}
      <div className="card shuttle">
        <dl className="details">
          <dt>Identifier</dt>
          <dd data-testid="shuttle-id">{data.identifier}</dd>
          <dt>Status</dt>
          <dd><span className={`badge status-${data.status}`} data-testid="shuttle-status">{data.status}</span></dd>
          <dt>Battery</dt>
          <dd>
            <div className="battery">
              <div
                className="battery-track"
                role="progressbar"
                aria-label="Battery level"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={battery}
              >
                <div className={`battery-fill${battery < 20 ? ' low' : ''}`} style={{ width: `${battery}%` }} />
              </div>
              <strong data-testid="shuttle-battery">{battery}%</strong>
            </div>
          </dd>
        </dl>
        <p className="hint">
          Values come from the database. Status editing and hardware communication are out of scope.
          {updated ? ` Last updated ${updated.toLocaleTimeString()}.` : ''}
        </p>
      </div>
    </section>
  );
}
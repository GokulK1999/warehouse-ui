import type { HistoryPoint } from './types';

const W = 700, H = 290;
const PAD = { left: 40, right: 12, top: 16, bottom: 40 };

function dayLabel(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', timeZone: 'UTC',
  });
}

export default function OccupancyChart({ history }: { history: HistoryPoint[] }) {
  if (history.length === 0) return <p className="hint">No history available.</p>;

  const total = Math.max(...history.map((p) => p.occupied + p.free), 1);
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const band = innerW / history.length;
  const barW = band * 0.62;
  const y = (v: number) => PAD.top + innerH - (v / total) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * total));

  const summary = history
    .map((p) => `${dayLabel(p.date)}: ${p.occupied} occupied, ${p.free} free`)
    .join('; ');

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Occupancy over the last 7 days. ${summary}`}
        className="chart" data-testid="occupancy-chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid-line" />
            <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" className="axis-text">{t}</text>
          </g>
        ))}
        {history.map((p, i) => {
          const x = PAD.left + i * band + (band - barW) / 2;
          const occH = (p.occupied / total) * innerH;
          const freeH = (p.free / total) * innerH;
          const occY = y(p.occupied);
          const freeY = occY - freeH;
          return (
            <g key={p.date} data-testid={`bar-${p.date}`}>
              <rect x={x} y={freeY} width={barW} height={freeH} rx={3} className="bar-free" />
              <rect x={x} y={occY} width={barW} height={occH} rx={3} className="bar-occ" />
              {freeH >= 16 && (
                <text x={x + barW / 2} y={freeY + freeH / 2 + 4} textAnchor="middle" className="bar-text">{p.free}</text>
              )}
              {occH >= 16 && (
                <text x={x + barW / 2} y={occY + occH / 2 + 4} textAnchor="middle" className="bar-text">{p.occupied}</text>
              )}
              <text x={x + barW / 2} y={H - PAD.bottom + 18} textAnchor="middle" className="axis-text">
                {dayLabel(p.date)}
              </text>
            </g>
          );
        })}
      </svg>
      <ul className="legend" aria-label="Chart legend">
        <li><span className="swatch occupied" />● Occupied storage locations</li>
        <li><span className="swatch free" />○ Free storage locations</li>
      </ul>
    </div>
  );
}
import { useState } from 'react';
import type { HistoryPoint } from './types';

const W = 700, H = 300;
const PAD = { left: 40, right: 14, top: 18, bottom: 42 };

function dayLabel(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', timeZone: 'UTC',
  });
}

export default function OccupancyChart({ history }: { history: HistoryPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (history.length === 0) return <p className="hint">No history available.</p>;

  const total = Math.max(...history.map((p) => p.occupied + p.free), 1);
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const band = innerW / history.length;
  const barW = band * 0.6;
  const y = (v: number) => PAD.top + innerH - (v / total) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * total));
  const cx = (i: number) => PAD.left + i * band + band / 2;

  const summary = history
    .map((p) => `${dayLabel(p.date)}: ${p.occupied} occupied, ${p.free} free`)
    .join('; ');
  const trend = history.map((p, i) => `${cx(i)},${y(p.occupied)}`).join(' ');
  const last = history.length - 1;

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Occupancy over the last 7 days. ${summary}`}
        className="chart" data-testid="occupancy-chart">
        <defs>
          <linearGradient id="g-occ" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fecaca" />
            <stop offset="100%" stopColor="#f87171" />
          </linearGradient>
          <linearGradient id="g-free" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ecfdf3" />
            <stop offset="100%" stopColor="#bbf7d0" />
          </linearGradient>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid-line" />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="axis-text">{t}</text>
          </g>
        ))}

        {history.map((p, i) => {
          const x = cx(i) - barW / 2;
          const occH = (p.occupied / total) * innerH;
          const freeH = (p.free / total) * innerH;
          const occY = y(p.occupied);
          const freeY = occY - freeH;
          const isToday = i === last;
          return (
            <g key={p.date} data-testid={`bar-${p.date}`} className={`bar-group${hover === i ? ' active' : ''}`}
              style={{ animationDelay: `${i * 60}ms` }}>
              {hover === i && <rect x={PAD.left + i * band} y={PAD.top} width={band} height={innerH} className="hover-band" />}
              <rect x={x} y={freeY} width={barW} height={freeH} rx={5} className="bar-free" />
              <rect x={x} y={occY} width={barW} height={occH} rx={5} className="bar-occ" />
              {freeH >= 16 && (
                <text x={cx(i)} y={freeY + freeH / 2 + 4} textAnchor="middle" className="bar-text">{p.free}</text>
              )}
              {occH >= 16 && (
                <text x={cx(i)} y={occY + occH / 2 + 4} textAnchor="middle" className="bar-text">{p.occupied}</text>
              )}
              <text x={cx(i)} y={H - PAD.bottom + 20} textAnchor="middle"
                className={isToday ? 'axis-text today' : 'axis-text'}>
                {isToday ? 'Today' : dayLabel(p.date)}
              </text>
            </g>
          );
        })}

        <polyline points={trend} className="trend" />
        {history.map((p, i) => <circle key={p.date} cx={cx(i)} cy={y(p.occupied)} r={3.5} className="trend-dot" />)}

        {/* Invisible hover targets drawn last so they receive the mouse. */}
        {history.map((p, i) => (
          <rect key={`hit-${p.date}`} x={PAD.left + i * band} y={PAD.top} width={band} height={innerH}
            fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
        ))}

        {hover !== null && (() => {
          const p = history[hover];
          const w = 150, h = 50;
          const tx = Math.min(Math.max(cx(hover) - w / 2, PAD.left), W - PAD.right - w);
          return (
            <g className="tip" pointerEvents="none">
              <rect x={tx} y={PAD.top + 6} width={w} height={h} rx={8} />
              <text x={tx + 10} y={PAD.top + 24} className="tip-title">{dayLabel(p.date)}</text>
              <text x={tx + 10} y={PAD.top + 42} className="tip-body">{p.occupied} occupied · {p.free} free</text>
            </g>
          );
        })()}
      </svg>
      <ul className="legend" aria-label="Chart legend">
        <li><span className="swatch occupied" />● Occupied storage locations</li>
        <li><span className="swatch free" />○ Free storage locations</li>
        <li><span className="line-key" />Occupied trend</li>
      </ul>
    </div>
  );
}
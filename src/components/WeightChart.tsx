import { useRef } from 'react';
import type { WeightEntry } from '../lib/store';
import { daysBetween, fmtShort, todayKey } from '../lib/date';

let drawnOnce = false;

export function WeightChart({ data, target, start }: { data: WeightEntry[]; target: number; start: number }) {
  const animate = useRef(!drawnOnce);
  drawnOnce = true;

  const W = 340, H = 180, padL = 30, padR = 10, padT = 14, padB = 24;
  const pts = data.length ? data : [{ date: todayKey(), kg: start }];
  const first = pts[0].date;
  const spanDays = Math.max(28, daysBetween(first, pts[pts.length - 1].date) + 7);
  const lo = Math.floor(Math.min(start, ...pts.map((p) => p.kg)) - 1);
  const hi = Math.ceil(Math.max(target, ...pts.map((p) => p.kg)) + 1);
  const x = (d: string) => padL + (daysBetween(first, d) / spanDays) * (W - padL - padR);
  const y = (kg: number) => padT + (1 - (kg - lo) / (hi - lo)) * (H - padT - padB);

  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(p.kg).toFixed(1)}`).join(' ');
  const area = `${line} L${x(pts[pts.length - 1].date).toFixed(1)} ${H - padB} L${x(first).toFixed(1)} ${H - padB} Z`;
  const ticks = [lo, Math.round((lo + hi) / 2), hi];
  const last = pts[pts.length - 1];

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
      aria-label={`Grafik berat badan. Terakhir ${last.kg} kg, target ${target} kg.`}>
      <defs>
        <linearGradient id="areaGrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c6f432" stopOpacity="0.22" />
          <stop offset="1" stopColor="#c6f432" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line className="grid" x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} />
          <text x={padL - 6} y={y(t) + 3} textAnchor="end">{t}</text>
        </g>
      ))}
      <line className="target" x1={padL} x2={W - padR} y1={y(target)} y2={y(target)} />
      <text x={W - padR} y={y(target) - 5} textAnchor="end" style={{ fill: 'var(--text-2)', fontWeight: 600 }}>Target {target} kg</text>
      {pts.length > 1 && <path className="area" d={area} />}
      {pts.length > 1 && <path className={`line ${animate.current ? 'draw' : ''}`} d={line} pathLength={1} />}
      {pts.map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.kg)} r={p === last ? 4.5 : 2.5} fill={p === last ? '#c6f432' : '#14161a'} stroke="#c6f432" strokeWidth="1.5" />)}
      <text x={padL} y={H - 6}>{fmtShort(first)}</text>
      {pts.length > 1 && <text x={x(last.date)} y={H - 6} textAnchor="middle">{fmtShort(last.date)}</text>}
    </svg>
  );
}

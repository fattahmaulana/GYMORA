import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { House, Dumbbell, Utensils, TrendingUp, User } from 'lucide-react';
import { tap } from '../lib/native';

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect width="24" height="24" rx="7" fill="var(--accent)" />
      <path d="M6 15.5 L12 9.5 L18 15.5" fill="none" stroke="#0b0c0e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8.5 18.5 L15.5 18.5" stroke="#0b0c0e" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function TopBar({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return (
    <div className="topbar">
      {left ?? <div className="brand"><Logo /> GYMORA</div>}
      {right ?? <span />}
    </div>
  );
}

export function Check({ on }: { on: boolean }) {
  return (
    <span className={`check ${on ? 'on' : ''}`} aria-hidden>
      <svg width="14" height="14" viewBox="0 0 14 14">
        <path d="M2.5 7.5 L5.8 10.5 L11.5 3.8" fill="none" stroke="#0b0c0e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Ring({ progress, size = 248, stroke = 12, children, pulse = false }:
  { progress: number; size?: number; stroke?: number; children?: ReactNode; pulse?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className={`ring-wrap ${pulse ? 'pulse' : ''}`} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`}>
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        <circle className="ring-val" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, progress)))} />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

export function Seg<T extends string>({ options, value, onChange, label }:
  { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  const i = options.findIndex((o) => o.value === value);
  return (
    <div className="seg" role="tablist" aria-label={label}>
      <span className="seg-pill" style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${i * 100}%)` }} />
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  if (!open) return null;
  const host = document.querySelector('.shell') ?? document.body;
  return createPortal(
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label}>
        <div className="sheet-handle" />
        {children}
      </div>
    </>,
    host,
  );
}

export function useCountUp(target: number, duration = 400, decimals = 0) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const start = from.current;
    if (reduce || start === target) { setV(target); from.current = target; return; }
    let raf = 0; const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / duration);
      const e = 1 - Math.pow(1 - k, 3);
      setV(+(start + (target - start) * e).toFixed(decimals));
      if (k < 1) raf = requestAnimationFrame(step); else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, decimals]);
  return v;
}

export type Tab = 'home' | 'library' | 'nutrition' | 'progress' | 'profile';
const TABS: { id: Tab; label: string; Icon: typeof House }[] = [
  { id: 'home', label: 'Beranda', Icon: House },
  { id: 'library', label: 'Latihan', Icon: Dumbbell },
  { id: 'nutrition', label: 'Nutrisi', Icon: Utensils },
  { id: 'progress', label: 'Progres', Icon: TrendingUp },
  { id: 'profile', label: 'Profil', Icon: User },
];

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const i = TABS.findIndex((t) => t.id === tab);
  const head = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = head.current; if (!el) return;
    el.classList.remove('wobble'); void el.offsetWidth; el.classList.add('wobble');
  }, [i]);
  // Trailing blobs: later ones are slower and slightly thinner, so the drop tapers like slime.
  const TRAIL: [number, boolean][] = [[600, true], [570, true], [540, false], [510, false]];
  const lane = (d: number, thin: boolean, k: number) => (
    <span key={k} className="goo-lane" style={{ transform: `translateX(${i * 100}%)`, ['--d' as string]: `${d}ms` }}>
      <span className={`goo-blob ${thin ? 'thin' : ''}`} />
    </span>
  );
  return (
    <nav className="tabbar" aria-label="Navigasi utama">
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
        <filter id="goo" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
        </filter>
      </svg>
      <div className="tabbar-inner">
        <div className="goo" aria-hidden>
          {TRAIL.map(([d, thin], k) => lane(d, thin, k))}
          <span className="goo-lane lead" style={{ transform: `translateX(${i * 100}%)` }}><span className="goo-blob" /></span>
        </div>
        <div className="pill-layer" aria-hidden>
          <span className="goo-lane lead" style={{ transform: `translateX(${i * 100}%)` }}><span ref={head} className="goo-blob" /></span>
        </div>
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => { if (id !== tab) tap(); onChange(id); }}>
            <span className="tab-ico"><Icon size={21} strokeWidth={tab === id ? 2.1 : 1.75} /></span>
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return <div className="toast" role="status" key={msg + Date.now()}>{msg}</div>;
}

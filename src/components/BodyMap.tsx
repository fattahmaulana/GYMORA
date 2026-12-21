import { MUSCLE_LABEL, type Muscle } from '../data/program';
import { ANCHORS, BASE, BASE_MIRROR, FIBRES, SHAPES, type Shape } from './anatomy';

type View = 'f' | 'b';

interface Props {
  primary: Muscle[];
  secondary?: Muscle[];
  /** both: front + back side by side. auto: the side that shows most of the primary muscles. */
  view?: 'front' | 'back' | 'both' | 'auto';
  height?: number;
  /** Crop to shoulders-to-hips for small thumbnails. */
  crop?: boolean;
  /** Draw labelled callouts for the trained muscles (single view only). */
  callouts?: boolean;
  label?: boolean;
}

const has = (v: View, m: Muscle) => SHAPES.some((s) => s.v === v && s.k === m);

// The side on which each muscle is best seen. Muscles seen equally from both sides are left out.
const MAIN: Partial<Record<Muscle, View>> = {
  chest: 'f', delt_front: 'f', biceps: 'f', core: 'f',
  upper_back: 'b', lats: 'b', delt_rear: 'b', lower_back: 'b', triceps: 'b', glutes: 'b',
};

export function bestView(primary: Muscle[]): View {
  const score = (v: View) => primary.filter((m) => has(v, m)).length * 2 + primary.filter((m) => MAIN[m] === v).length * 3;
  return score('b') > score('f') ? 'b' : 'f';
}

const MIRROR = 'translate(200 0) scale(-1 1)';

function Figure({ v, cls }: { v: View; cls: (k: Muscle | null) => string }) {
  const draw = (list: Shape[], fibre: boolean) =>
    list.filter((s) => s.v === v).map((s, i) => {
      const c = `${fibre ? 'fib' : 'mu'} ${cls(s.k)}`;
      return (
        <g key={i}>
          <path className={c} d={s.d} />
          {s.m && <path className={c} d={s.d} transform={MIRROR} />}
        </g>
      );
    });
  return (
    <g>
      <g className="skin">
        {BASE.map((d, i) => <path key={i} d={d} />)}
        {BASE_MIRROR.map((d, i) => <g key={i}><path d={d} /><path d={d} transform={MIRROR} /></g>)}
      </g>
      {draw(SHAPES, false)}
      {draw(FIBRES, true)}
    </g>
  );
}

function Defs() {
  return (
    <defs>
      <linearGradient id="bmN" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b424c" /><stop offset="1" stopColor="#272c33" /></linearGradient>
      <linearGradient id="bmP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e2ff6b" /><stop offset="1" stopColor="#93c21a" /></linearGradient>
      <linearGradient id="bmS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6b7f2a" /><stop offset="1" stopColor="#46541e" /></linearGradient>
    </defs>
  );
}

export function BodyMap({ primary, secondary = [], view = 'both', height = 220, crop = false, callouts = false, label = false }: Props) {
  const cls = (k: Muscle | null) => (k && primary.includes(k) ? 'p' : k && secondary.includes(k) ? 's' : '');
  const views: View[] = view === 'both' ? ['f', 'b'] : view === 'front' ? ['f'] : view === 'back' ? ['b'] : [bestView(primary)];
  const name = [...primary, ...secondary].map((m) => MUSCLE_LABEL[m]).join(', ');
  const aria = `Otot yang bekerja: ${name}`;

  if (callouts && views.length === 1) return <Callouts v={views[0]} primary={primary} secondary={secondary} height={height} cls={cls} aria={aria} />;

  const vb = crop ? '18 50 164 226' : `0 ${label ? 0 : 4} ${views.length * 200} ${label ? 436 : 414}`;
  return (
    <svg className="bodymap" viewBox={vb} height={height} role="img" aria-label={aria}>
      <Defs />
      {views.map((v, i) => (
        <g key={v} transform={`translate(${i * 200} 0)`}>
          <Figure v={v} cls={cls} />
          {label && <text x="100" y="432" textAnchor="middle" className="bm-cap">{v === 'f' ? 'DEPAN' : 'BELAKANG'}</text>}
        </g>
      ))}
    </svg>
  );
}

function Callouts({ v, primary, secondary, height, cls, aria }:
  { v: View; primary: Muscle[]; secondary: Muscle[]; height: number; cls: (k: Muscle | null) => string; aria: string }) {
  const list = [...primary, ...secondary].filter((m, i, a) => a.indexOf(m) === i && ANCHORS[v][m]);
  // Alternate sides, then spread labels vertically so they never overlap.
  const sides: { m: Muscle; ax: number; ay: number; y: number; left: boolean }[] = list.map((m, i) => {
    const [x, y] = ANCHORS[v][m]!;
    const left = i % 2 === 0;
    return { m, ax: left ? x : 200 - x, ay: y, y, left };
  });
  for (const left of [true, false]) {
    const col = sides.filter((s) => s.left === left).sort((a, b) => a.ay - b.ay);
    for (let i = 1; i < col.length; i++) col[i].y = Math.max(col[i].y, col[i - 1].y + 20);
  }
  return (
    <svg className="bodymap" viewBox="-86 4 372 294" width="100%" style={{ maxHeight: height }} role="img" aria-label={aria}>
      <Defs />
      <Figure v={v} cls={cls} />
      {sides.map(({ m, ax, ay, y, left }) => {
        const edge = left ? 30 : 170;
        const p = primary.includes(m);
        return (
          <g key={m} className={`bm-call ${p ? 'p' : ''}`}>
            <polyline points={`${ax},${ay} ${edge},${y} ${left ? edge - 14 : edge + 14},${y}`} />
            <circle cx={ax} cy={ay} r="3" />
            <text x={left ? edge - 18 : edge + 18} y={y + 4} textAnchor={left ? 'end' : 'start'}>{MUSCLE_LABEL[m].replace(' (sayap punggung)', '')}</text>
          </g>
        );
      })}
    </svg>
  );
}

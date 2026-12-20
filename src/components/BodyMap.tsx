import type { Muscle } from '../data/program';

const BACK_MUSCLES: Muscle[] = ['upper_back', 'lats', 'lower_back', 'triceps', 'delt_rear', 'glutes'];

interface Props {
  primary: Muscle[];
  secondary?: Muscle[];
  view?: 'front' | 'back' | 'both' | 'auto';
  height?: number;
  label?: boolean;
}

export function BodyMap({ primary, secondary = [], view = 'both', height = 220, label = false }: Props) {
  const cls = (m: Muscle) => `m ${primary.includes(m) ? 'p' : secondary.includes(m) ? 's' : ''}`;
  const resolved = view === 'auto'
    ? (primary.filter((m) => BACK_MUSCLES.includes(m)).length > primary.length / 2 ? 'back' : 'front')
    : view;
  const figures = resolved === 'both' ? ['front', 'back'] : [resolved];
  const w = figures.length * 120;
  const name = [...primary].join(', ');

  return (
    <svg className="bodymap" viewBox={`0 ${label ? -2 : 6} ${w} ${label ? 222 : 200}`} height={height} role="img" aria-label={`Otot yang bekerja: ${name}`}>
      {figures.map((f, i) => (
        <g key={f} transform={`translate(${i * 120} 0)`}>
          <Base />
          {f === 'front' ? <Front cls={cls} /> : <Back cls={cls} />}
          {label && <text x="60" y="216" textAnchor="middle" fill="var(--text-3)" fontSize="10" fontWeight="600" letterSpacing="0.08em">{f === 'front' ? 'DEPAN' : 'BELAKANG'}</text>}
        </g>
      ))}
    </svg>
  );
}

const Mirror = ({ children }: { children: React.ReactNode }) => (
  <>
    {children}
    <g transform="translate(120 0) scale(-1 1)">{children}</g>
  </>
);

function Base() {
  return (
    <g className="base">
      <circle cx="60" cy="19" r="11" />
      <rect x="54.5" y="28" width="11" height="12" rx="4" />
      <path d="M38 46 Q60 36 82 46 L83 102 Q60 113 37 102 Z" />
      <Mirror>
        <path d="M33 47 Q23 51 22 72 L21 96 L32 97 L36 70 Z" />
        <path d="M21 99 L31.5 99 L29.5 134 Q25 137 20.5 134 Z" />
        <path d="M40 104 Q50 110 59 110 L57 198 L45 198 Q40 150 40 104 Z" />
      </Mirror>
    </g>
  );
}

function Front({ cls }: { cls: (m: Muscle) => string }) {
  return (
    <g>
      <rect className={cls('core')} x="47.5" y="71" width="25" height="33" rx="8" />
      <Mirror>
        <path className={cls('chest')} d="M44 50 Q52 46.5 59 48.5 L59 66 Q50 69.5 43.5 64.5 Q41 57 44 50 Z" />
        <ellipse className={cls('delt_front')} cx="36.5" cy="52.5" rx="6.5" ry="8" />
        <ellipse className={cls('delt_side')} cx="28.5" cy="56" rx="4.5" ry="8.5" />
        <ellipse className={cls('biceps')} cx="28" cy="78" rx="5.5" ry="12" />
        <ellipse className={cls('forearms')} cx="25.5" cy="114" rx="4.2" ry="14" />
      </Mirror>
    </g>
  );
}

function Back({ cls }: { cls: (m: Muscle) => string }) {
  return (
    <g>
      <path className={cls('upper_back')} d="M47 43 Q60 38.5 73 43 L77 52 L68 69 L52 69 L43 52 Z" />
      <rect className={cls('lower_back')} x="51.5" y="73" width="17" height="27" rx="6" />
      <Mirror>
        <ellipse className={cls('delt_rear')} cx="35" cy="52" rx="7" ry="7.5" />
        <ellipse className={cls('delt_side')} cx="28" cy="57" rx="4.3" ry="8" />
        <path className={cls('lats')} d="M41.5 57 L49.5 71 L49.5 97 Q43 93 40 82 Z" />
        <ellipse className={cls('triceps')} cx="28" cy="79" rx="5.5" ry="12" />
        <ellipse className={cls('forearms')} cx="25.5" cy="114" rx="4.2" ry="14" />
        <ellipse className={cls('glutes')} cx="51" cy="112" rx="9" ry="9.5" />
      </Mirror>
    </g>
  );
}

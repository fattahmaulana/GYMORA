/** Looping demo moves played through the real analyzers, so the coach can be shown without a camera. */
import type { Lm } from './analyzers';
import { curlPose, dipsPose, lateralPose, pushupPose, supermanPose } from './poses';

/** One keyframe: target parameters, time to reach them, and a caption for what is being shown. */
type Key = { p: number[]; ms: number; label?: string };
interface Script { exercise: string; build: (p: number[]) => Lm[]; keys: Key[] }

const pushup: Script = {
  exercise: 'pushup',
  build: ([theta, hip]) => pushupPose(theta, hip),
  keys: [
    { p: [170, 0], ms: 900, label: 'Repetisi benar: turun 2 detik, badan lurus' },
    { p: [80, 0], ms: 2000 }, { p: [170, 0], ms: 1000 },
    { p: [170, 0.06], ms: 400, label: 'Contoh salah: pinggul turun' },
    { p: [80, 0.06], ms: 2000 }, { p: [170, 0.06], ms: 1000 }, { p: [170, 0], ms: 400 },
    { p: [125, 0], ms: 1300, label: 'Contoh salah: turun cuma setengah' }, { p: [170, 0], ms: 1000 },
    { p: [170, 0], ms: 500, label: 'Contoh salah: turun terlalu cepat' },
    { p: [80, 0], ms: 350 }, { p: [170, 0], ms: 1000 },
    { p: [170, 0], ms: 600, label: 'Repetisi benar' }, { p: [80, 0], ms: 2000 }, { p: [170, 0], ms: 1000 }, { p: [170, 0], ms: 1600 },
  ],
};

const curl: Script = {
  exercise: 'curl',
  build: ([theta, drift, lean]) => curlPose(theta, drift, lean),
  keys: [
    { p: [170, 0, 0], ms: 1000, label: 'Repetisi benar: siku diam di samping badan' },
    { p: [45, 0, 0], ms: 1000 }, { p: [170, 0, 0], ms: 1600 },
    { p: [170, 0, 0], ms: 400, label: 'Contoh salah: siku maju ke depan' },
    { p: [45, 0.09, 0], ms: 1000 }, { p: [170, 0, 0], ms: 1600 },
    { p: [170, 0, 0], ms: 400, label: 'Contoh salah: punggung mengayun' },
    { p: [45, 0, 0.07], ms: 1000 }, { p: [170, 0, 0], ms: 1600 }, { p: [170, 0, 0], ms: 1600 },
  ],
};

const lateral: Script = {
  exercise: 'lateral_raise',
  build: ([l, r, s]) => lateralPose(l, r, s),
  keys: [
    { p: [10, 10, 0], ms: 1000, label: 'Repetisi benar: angkat sampai setinggi bahu' },
    { p: [85, 85, 0], ms: 1200 }, { p: [10, 10, 0], ms: 1300 },
    { p: [10, 10, 0], ms: 400, label: 'Contoh salah: terlalu tinggi' },
    { p: [125, 125, 0], ms: 1200 }, { p: [10, 10, 0], ms: 1300 },
    { p: [10, 10, 0], ms: 400, label: 'Contoh salah: lengan tidak sama tinggi' },
    { p: [90, 55, 0], ms: 1200 }, { p: [10, 10, 0], ms: 1300 },
    { p: [10, 10, 0], ms: 400, label: 'Contoh salah: bahu naik ke telinga' },
    { p: [85, 85, 0.035], ms: 1200 }, { p: [10, 10, 0], ms: 1300 }, { p: [10, 10, 0], ms: 1400 },
  ],
};

const superman: Script = {
  exercise: 'superman',
  build: ([arch, legs]) => supermanPose(arch, legs),
  keys: [
    { p: [0, 0.5], ms: 900, label: 'Repetisi benar: angkat dada dan kaki, tahan 2 detik' },
    { p: [22, 0.5], ms: 700 }, { p: [22, 0.5], ms: 2200 }, { p: [0, 0.5], ms: 700 },
    { p: [0, 0.5], ms: 400, label: 'Contoh salah: tahan terlalu singkat' },
    { p: [22, 0.5], ms: 700 }, { p: [22, 0.5], ms: 500 }, { p: [0, 0.5], ms: 700 },
    { p: [0, 0], ms: 400, label: 'Contoh salah: kaki tidak ikut terangkat' },
    { p: [22, 0], ms: 700 }, { p: [22, 0], ms: 2200 }, { p: [0, 0], ms: 700 }, { p: [0, 0.5], ms: 1400 },
  ],
};

const dips: Script = {
  exercise: 'dips',
  build: ([theta]) => dipsPose(theta),
  keys: [
    { p: [170], ms: 900, label: 'Repetisi benar: lengan atas sejajar lantai' },
    { p: [90], ms: 1500 }, { p: [170], ms: 1000 },
    { p: [170], ms: 400, label: 'Contoh salah: turun terlalu dalam' },
    { p: [55], ms: 1500 }, { p: [170], ms: 1000 }, { p: [170], ms: 1500 },
  ],
};

const SCRIPTS: Record<string, Script> = { pushup, curl, lateral_raise: lateral, superman, dips };

export interface Demo {
  /** Exercise the demo actually shows (falls back to push-up). */
  exercise: string;
  fallback: boolean;
  duration: number;
  frame: (t: number) => { lm: Lm[]; label: string };
}

export function createDemo(exerciseId: string): Demo {
  const s = SCRIPTS[exerciseId] ?? pushup;
  const total = s.keys.slice(1).reduce((n, k) => n + k.ms, 0);
  return {
    exercise: s.exercise,
    fallback: !SCRIPTS[exerciseId],
    duration: total,
    frame: (tRaw) => {
      let t = tRaw % total;
      let label = s.keys[0].label ?? '';
      for (let i = 1; i < s.keys.length; i++) {
        const a = s.keys[i - 1], b = s.keys[i];
        if (a.label) label = a.label;
        if (t <= b.ms) {
          const k = t / b.ms;
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // ease in-out
          return { lm: s.build(a.p.map((v, j) => v + (b.p[j] - v) * e)), label };
        }
        t -= b.ms;
      }
      const last = s.keys[s.keys.length - 1];
      return { lm: s.build(last.p), label };
    },
  };
}

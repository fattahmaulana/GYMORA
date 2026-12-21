/* Synthetic-pose tests for the exercise analyzers. Run: npm run test:vision */
import { createAnalyzer, type Lm } from '../src/vision/analyzers';

const blank = (): Lm[] => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
const rad = (d: number) => (d * Math.PI) / 180;
type Pt = { x: number; y: number };
const set = (lm: Lm[], i: number, p: Pt) => { lm[i] = { ...p, visibility: 0.95 }; };

/** Side view push-up / dips style arm: wrist fixed, shoulder above it, elbow angle theta. */
function pushupPose(theta: number, hipOffset = 0): Lm[] {
  const lm = blank();
  const u = 0.12, f = 0.12, W = { x: 0.3, y: 0.78 };
  const d = Math.sqrt(u * u + f * f - 2 * u * f * Math.cos(rad(theta)));
  const S = { x: W.x, y: W.y - d };
  const a = Math.acos((f * f + d * d - u * u) / (2 * f * d));
  const E = { x: W.x + f * Math.sin(a), y: W.y - f * Math.cos(a) };
  const A = { x: 0.9, y: 0.76 };
  const H = { x: S.x + (A.x - S.x) * 0.45, y: S.y + (A.y - S.y) * 0.45 + hipOffset };
  const K = { x: (H.x + A.x) / 2, y: (H.y + A.y) / 2 };
  set(lm, 11, S); set(lm, 13, E); set(lm, 15, W); set(lm, 23, H); set(lm, 25, K); set(lm, 27, A);
  set(lm, 7, { x: S.x - 0.05, y: S.y - 0.02 });
  // right side hidden
  for (const i of [12, 14, 16, 24, 26, 28]) lm[i] = { ...lm[i - 1], visibility: 0.2 };
  return lm;
}

/** Standing side view curl. */
function curlPose(theta: number, drift = 0, lean = 0): Lm[] {
  const lm = blank();
  const H = { x: 0.5, y: 0.55 };
  const S = { x: 0.5 + lean, y: 0.3 };
  const E = { x: S.x - drift, y: S.y + 0.13 };
  const phi = rad(180 - theta);
  const W = { x: E.x - 0.12 * Math.sin(phi), y: E.y + 0.12 * Math.cos(phi) };
  set(lm, 11, S); set(lm, 13, E); set(lm, 15, W); set(lm, 23, H); set(lm, 25, { x: 0.5, y: 0.72 }); set(lm, 27, { x: 0.5, y: 0.9 });
  set(lm, 7, { x: S.x, y: 0.22 });
  for (const i of [12, 14, 16, 24, 26, 28]) lm[i] = { ...lm[i - 1], visibility: 0.2 };
  return lm;
}

/** Front view lateral raise, arm angle phi from the torso, shoulders lifted by shrug. */
function lateralPose(phiL: number, phiR = phiL, shrug = 0): Lm[] {
  const lm = blank();
  const LS = { x: 0.42, y: 0.3 - shrug }, RS = { x: 0.58, y: 0.3 - shrug };
  const arm = (S: Pt, phi: number, dir: number) => ({
    E: { x: S.x + dir * 0.1 * Math.sin(rad(phi)), y: S.y + 0.1 * Math.cos(rad(phi)) },
    W: { x: S.x + dir * 0.2 * Math.sin(rad(phi)), y: S.y + 0.2 * Math.cos(rad(phi)) },
  });
  const l = arm(LS, phiL, -1), r = arm(RS, phiR, 1);
  set(lm, 11, LS); set(lm, 12, RS); set(lm, 13, l.E); set(lm, 14, r.E); set(lm, 15, l.W); set(lm, 16, r.W);
  set(lm, 23, { x: 0.45, y: 0.55 }); set(lm, 24, { x: 0.55, y: 0.55 });
  set(lm, 25, { x: 0.45, y: 0.72 }); set(lm, 26, { x: 0.55, y: 0.72 }); set(lm, 27, { x: 0.45, y: 0.9 }); set(lm, 28, { x: 0.55, y: 0.9 });
  set(lm, 7, { x: 0.45, y: 0.2 }); set(lm, 8, { x: 0.55, y: 0.2 });
  return lm;
}

/** Plays keyframes [value, ms] through a pose builder at 30 fps. */
function run(id: string, build: (v: number) => Lm[], keys: [number, number][]) {
  const an = createAnalyzer(id);
  let t = 0; const cues = new Set<string>(); let out = an.update(build(keys[0][0]), 1, t);
  for (let k = 1; k < keys.length; k++) {
    const [from] = keys[k - 1]; const [to, ms] = keys[k];
    const n = Math.max(1, Math.round(ms / 33));
    for (let i = 1; i <= n; i++) {
      t += 33;
      out = an.update(build(from + (to - from) * (i / n)), 1, t);
      if (out.cue) cues.add(out.cue.text);
    }
  }
  return { reps: out.reps, cues: [...cues], good: out.lastRepGood };
}

let fails = 0;
function check(name: string, cond: boolean, info: unknown) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`, cond ? '' : JSON.stringify(info));
  if (!cond) fails++;
}
const has = (cues: string[], s: string) => cues.some((c) => c.includes(s));
const reps = (n: number, down: number, up: number, low = 80, high = 170): [number, number][] =>
  [[high, 300], ...Array.from({ length: n }, () => [[low, down], [high, up]] as [number, number][]).flat(), [high, 400]];

// Push-up
let r = run('pushup', (v) => pushupPose(v), reps(3, 2000, 1000));
check('push-up: 3 good reps counted', r.reps === 3 && r.good === true, r);
r = run('pushup', (v) => pushupPose(v, 0.06), reps(2, 2000, 1000));
check('push-up: hip sag flagged', r.reps === 2 && has(r.cues, 'Pinggul turun'), r);
r = run('pushup', (v) => pushupPose(v, -0.08), reps(1, 2000, 1000));
check('push-up: hip pike flagged', has(r.cues, 'terlalu tinggi'), r);
r = run('pushup', (v) => pushupPose(v), reps(2, 1500, 1000, 125));
check('push-up: half reps not counted + depth cue', r.reps === 0 && has(r.cues, 'lebih dalam'), r);
r = run('pushup', (v) => pushupPose(v), reps(2, 300, 600));
check('push-up: fast lowering flagged', r.reps === 2 && has(r.cues, 'lebih pelan'), r);
r = run('pushup', (v) => curlPose(v), reps(3, 1000, 1000, 60, 170));
check('push-up: standing arm bends ignored', r.reps === 0 && has(r.cues, 'posisi push-up'), r);

// Curl
r = run('curl', (v) => curlPose(v), reps(3, 1000, 1500, 45, 170));
check('curl: 3 good reps', r.reps === 3 && r.good === true, r);
r = run('curl', (v) => curlPose(v, 0.09), reps(1, 1000, 1500, 45, 170));
check('curl: elbow drift flagged', has(r.cues, 'Siku tetap'), r);
r = run('curl', (v) => curlPose(v, 0, (170 - v) / 125 * 0.07), reps(1, 1000, 1500, 45, 170));
check('curl: body swing flagged', has(r.cues, 'ayun'), r);

// Lateral raise
r = run('lateral_raise', (v) => lateralPose(v), reps(3, 1200, 1200, 85, 10));
check('lateral: 3 good reps', r.reps === 3 && r.good === true, r);
r = run('lateral_raise', (v) => lateralPose(v), reps(1, 1200, 1200, 125, 10));
check('lateral: too high flagged', has(r.cues, 'setinggi bahu'), r);
r = run('lateral_raise', (v) => lateralPose(v, v * 0.6), reps(1, 1200, 1200, 90, 10));
check('lateral: uneven arms flagged', has(r.cues, 'sama tinggi'), r);
r = run('lateral_raise', (v) => lateralPose(v, v, v > 40 ? 0.035 : 0), reps(1, 1200, 1200, 85, 10));
check('lateral: shrug flagged', has(r.cues, 'Turunkan bahu'), r);

// Superman: prone, arch = chest lift + leg lift (degrees)
function supermanPose(arch: number, legShare = 0.5): Lm[] {
  const lm = blank();
  const H = { x: 0.5, y: 0.8 };
  const a = rad(arch * (1 - legShare)), b = rad(arch * legShare);
  const S = { x: H.x - 0.25 * Math.cos(a), y: H.y - 0.25 * Math.sin(a) };
  const A = { x: H.x + 0.35 * Math.cos(b), y: H.y - 0.35 * Math.sin(b) };
  set(lm, 11, S); set(lm, 13, { x: S.x - 0.1, y: S.y }); set(lm, 15, { x: S.x - 0.2, y: S.y }); set(lm, 23, H);
  set(lm, 25, { x: (H.x + A.x) / 2, y: (H.y + A.y) / 2 }); set(lm, 27, A); set(lm, 7, { x: S.x - 0.04, y: S.y - 0.02 });
  for (const i of [12, 14, 16, 24, 26, 28]) lm[i] = { ...lm[i - 1], visibility: 0.2 };
  return lm;
}
r = run('superman', (v) => supermanPose(v), [[0, 300], [22, 600], [22, 2200], [0, 600], [22, 600], [22, 2200], [0, 600]]);
check('superman: 2 holds of 2 s counted', r.reps === 2, r);
r = run('superman', (v) => supermanPose(v), [[0, 300], [22, 600], [22, 500], [0, 600]]);
check('superman: short hold not counted + hold cue', r.reps === 0 && has(r.cues, 'Tahan 2 detik'), r);
r = run('superman', (v) => supermanPose(v, 0), [[0, 300], [22, 600], [22, 2200], [0, 600]]);
check('superman: legs not lifted flagged', has(r.cues, 'Angkat kaki'), r);

// Dips: upright torso, elbow angle
function dipsPose(theta: number): Lm[] {
  const lm = curlPose(170);
  const S = lm[11], H = lm[23];
  const phi = rad(180 - theta);
  const E = { x: S.x + 0.12 * Math.sin(rad(50)), y: S.y + 0.12 * Math.cos(rad(50)) };
  const W = { x: E.x - 0.12 * Math.sin(phi - rad(50)), y: E.y + 0.12 * Math.cos(phi - rad(50)) };
  set(lm, 13, E); set(lm, 15, W); void H;
  return lm;
}
r = run('dips', (v) => dipsPose(v), reps(3, 1500, 1000, 90, 170));
check('dips: 3 reps counted', r.reps === 3, r);
r = run('dips', (v) => dipsPose(v), reps(1, 1500, 1000, 55, 170));
check('dips: too deep flagged', has(r.cues, 'terlalu dalam'), r);

// Not visible
const an = createAnalyzer('pushup');
const o = an.update(null, 1, 0);
check('no person: asks to step back', !o.visible && !!o.cue?.text.includes('Badan'), o.cue);

console.log(fails ? `\n${fails} test(s) failed` : '\nAll vision tests passed');
process.exit(fails ? 1 : 0);

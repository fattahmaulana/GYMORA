/** Synthetic BlazePose skeletons, used by the analyzer tests and the in-app demo. Coordinates assume a square frame. */
import type { Lm } from './analyzers';

const blank = (): Lm[] => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
const rad = (d: number) => (d * Math.PI) / 180;
type Pt = { x: number; y: number };
const set = (lm: Lm[], i: number, p: Pt) => { lm[i] = { ...p, visibility: 0.95 }; };

/** Side view push-up / dips style arm: wrist fixed, shoulder above it, elbow angle theta. */
export function pushupPose(theta: number, hipOffset = 0): Lm[] {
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
export function curlPose(theta: number, drift = 0, lean = 0): Lm[] {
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
export function lateralPose(phiL: number, phiR = phiL, shrug = 0): Lm[] {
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


// Superman: prone, arch = chest lift + leg lift (degrees)
export function supermanPose(arch: number, legShare = 0.5): Lm[] {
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

// Dips: upright torso, elbow angle
export function dipsPose(theta: number): Lm[] {
  const lm = curlPose(170);
  const S = lm[11], H = lm[23];
  const phi = rad(180 - theta);
  const E = { x: S.x + 0.12 * Math.sin(rad(50)), y: S.y + 0.12 * Math.cos(rad(50)) };
  const W = { x: E.x - 0.12 * Math.sin(phi - rad(50)), y: E.y + 0.12 * Math.cos(phi - rad(50)) };
  set(lm, 13, E); set(lm, 15, W); void H;
  return lm;
}

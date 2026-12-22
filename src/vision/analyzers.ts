/**
 * Exercise analyzers on top of BlazePose (33 landmarks, normalised x/y, y pointing down).
 * Pure functions and small state machines, no DOM, so they can be tested with synthetic poses.
 */

export interface Lm { x: number; y: number; z?: number; visibility?: number }
export type Level = 'good' | 'fix' | 'info';
export interface Cue { id: string; text: string; level: Level }
export interface Output {
  reps: number;
  /** 0 = rest position, 1 = target reached. Drives the depth gauge. */
  progress: number;
  /** Key angle shown on the skeleton. */
  angle: { joint: number; deg: number } | null;
  /** Landmark indices to paint red. */
  bad: number[];
  cue: Cue | null;
  inPosition: boolean;
  visible: boolean;
  side: 'L' | 'R';
  lastRepGood: boolean | null;
}

// BlazePose indices
export const P = {
  nose: 0, lEar: 7, rEar: 8, lSh: 11, rSh: 12, lEl: 13, rEl: 14, lWr: 15, rWr: 16,
  lHip: 23, rHip: 24, lKn: 25, rKn: 26, lAn: 27, rAn: 28,
} as const;

export const CONNECTIONS: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [7, 11], [8, 12],
];

type V = { x: number; y: number };

/** Angle ABC in degrees, in an aspect-corrected space. */
export function angle(a: V, b: V, c: V): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const d = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
  if (!d) return 180;
  return (Math.acos(Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / d))) * 180) / Math.PI;
}

/** Angle of segment a→b from horizontal, 0..90. */
export function tiltFromHorizontal(a: V, b: V): number {
  const deg = Math.abs((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
  return deg > 90 ? 180 - deg : deg;
}

/** Signed distance of p from line a→b, positive = below the line on screen (y down). */
function belowLine(p: V, a: V, b: V): number {
  const t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1);
  const proj = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
  return p.y - proj.y;
}

const dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: V, b: V): V => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// ---------------------------------------------------------------- rep counter

interface CounterCfg {
  /** Value of the metric at the start/rest position is high (e.g. straight elbow). */
  restHigh: boolean;
  /** Threshold that counts as reaching the target (bottom of push-up, top of curl). */
  target: number;
  /** Threshold that counts as back at rest; completes the rep. */
  rest: number;
  /** Minimum time to hold at the target, ms. */
  holdMs?: number;
  /** Minimum time from leaving rest to reaching target, ms (controlled lowering). */
  minLeaveMs?: number;
  /** Minimum time from target back to rest, ms (controlled return). */
  minReturnMs?: number;
}

class RepCounter {
  reps = 0;
  phase: 'rest' | 'moving' | 'target' = 'rest';
  private leftRestAt = 0;
  /** First moment the metric crossed the rest threshold; the true start of the movement. */
  private startedAt = 0;
  private reachedAt = 0;
  private faults = new Set<string>();
  lastEvent: null | { type: 'rep'; good: boolean; faults: string[] } | { type: 'partial' } | { type: 'short-hold' } = null;

  constructor(private c: CounterCfg) {}

  private atTarget(m: number) { return this.c.restHigh ? m <= this.c.target : m >= this.c.target; }
  private atRest(m: number) { return this.c.restHigh ? m >= this.c.rest : m <= this.c.rest; }
  /** Moved clearly away from rest (25% of the way to the target). */
  private leaving(m: number) {
    const k = this.c.rest + (this.c.target - this.c.rest) * 0.25;
    return this.c.restHigh ? m < k : m > k;
  }

  progress(m: number) {
    const p = (m - this.c.rest) / (this.c.target - this.c.rest);
    return Math.max(0, Math.min(1, p));
  }

  fault(id: string) { if (this.phase !== 'rest') this.faults.add(id); }

  update(m: number, t: number) {
    this.lastEvent = null;
    if (this.phase === 'rest') {
      if (this.atRest(m)) this.startedAt = 0;
      else if (!this.startedAt) this.startedAt = t;
      if (this.leaving(m)) { this.phase = 'moving'; this.leftRestAt = this.startedAt || t; this.faults.clear(); }
    } else if (this.phase === 'moving') {
      if (this.atTarget(m)) {
        this.phase = 'target'; this.reachedAt = t;
        if (this.c.minLeaveMs && t - this.leftRestAt < this.c.minLeaveMs) this.faults.add('tempo_down');
      } else if (this.atRest(m)) { this.phase = 'rest'; this.startedAt = 0; this.lastEvent = { type: 'partial' }; }
    } else if (this.phase === 'target') {
      if (!this.atTarget(m) && this.c.holdMs && t - this.reachedAt < this.c.holdMs) {
        // Let go before the hold finished: wait for rest and report a short hold.
        if (this.atRest(m)) { this.phase = 'rest'; this.startedAt = 0; this.lastEvent = { type: 'short-hold' }; }
        return;
      }
      if (this.atRest(m)) {
        if (this.c.minReturnMs && t - this.reachedAt - (this.c.holdMs ?? 0) < this.c.minReturnMs) this.faults.add('tempo_up');
        this.reps++;
        this.phase = 'rest'; this.startedAt = 0;
        this.lastEvent = { type: 'rep', good: this.faults.size === 0, faults: [...this.faults] };
      }
    }
  }
}

// ---------------------------------------------------------------- base analyzer

export interface Spec {
  id: string;
  camera: 'side' | 'front';
  setup: string;
  start: string;
}

const FAULT_TEXT: Record<string, string> = {
  tempo_down: 'Turun lebih pelan, sekitar 2 detik.',
  tempo_up: 'Turunkan beban lebih pelan.',
};

export abstract class Analyzer {
  abstract spec: Spec;
  protected counter!: RepCounter;
  protected ema = new Map<string, number>();
  private side: 'L' | 'R' = 'L';
  private lastCue: Cue | null = null;
  private cueUntil = 0;
  private lastGood: boolean | null = null;
  protected baseline = new Map<string, number>();

  /** Landmark ids of one body side, left first. Override for front-view exercises. */
  protected sideJoints(): number[] { return [P.lSh, P.lEl, P.lWr, P.lHip, P.lKn, P.lAn]; }

  protected smooth(key: string, v: number, a = 0.45) {
    const prev = this.ema.get(key);
    const n = prev === undefined ? v : prev + a * (v - prev);
    this.ema.set(key, n);
    return n;
  }

  /** Pick the side facing the camera, with hysteresis so it doesn't flicker. */
  private pickSide(lm: Lm[]) {
    const l = this.sideJoints();
    const r = l.map((i) => i + 1);
    const vis = (ids: number[]) => ids.reduce((s, i) => s + (lm[i]?.visibility ?? 0), 0) / ids.length;
    const vl = vis(l), vr = vis(r);
    if (this.side === 'L' && vr > vl + 0.12) this.side = 'R';
    else if (this.side === 'R' && vl > vr + 0.12) this.side = 'L';
    return Math.max(vl, vr);
  }

  /** Returns side-specific landmarks in aspect-corrected coordinates. */
  protected pts(lm: Lm[], aspect: number) {
    const o = this.side === 'L' ? 0 : 1;
    const g = (i: number): V => ({ x: lm[i].x * aspect, y: lm[i].y });
    return {
      sh: g(P.lSh + o), el: g(P.lEl + o), wr: g(P.lWr + o), hip: g(P.lHip + o), kn: g(P.lKn + o), an: g(P.lAn + o), ear: g(P.lEar + o),
      ids: { sh: P.lSh + o, el: P.lEl + o, wr: P.lWr + o, hip: P.lHip + o, kn: P.lKn + o, an: P.lAn + o },
      all: g,
    };
  }

  /** Implemented per exercise. */
  protected abstract step(lm: Lm[], aspect: number, t: number): {
    metric: number | null; inPosition: boolean; positionHint?: string;
    faults: { id: string; text: string; joints: number[] }[]; angle?: { joint: number; deg: number } | null;
  };

  update(lm: Lm[] | null, aspect: number, t: number): Output {
    const base = { reps: this.counter.reps, side: this.side, lastRepGood: this.lastGood } as const;
    if (!lm || lm.length < 33) {
      return { ...base, progress: 0, angle: null, bad: [], inPosition: false, visible: false, cue: this.say({ id: 'novis', text: 'Badan belum terlihat. Mundur sampai seluruh badan masuk layar.', level: 'info' }, t, true) };
    }
    const vis = this.pickSide(lm);
    if (vis < 0.55) {
      return { ...base, side: this.side, progress: 0, angle: null, bad: [], inPosition: false, visible: false, cue: this.say({ id: 'novis', text: 'Badan belum terlihat utuh. Atur jarak atau cahaya.', level: 'info' }, t, true) };
    }
    const r = this.step(lm, aspect, t);
    const bad = r.faults.flatMap((f) => f.joints);
    let cue: Cue | null = null;

    if (!r.inPosition || r.metric === null) {
      cue = this.say({ id: 'pos', text: r.positionHint ?? this.spec.start, level: 'info' }, t, true);
      return { ...base, side: this.side, progress: 0, angle: r.angle ?? null, bad, inPosition: false, visible: true, cue };
    }

    for (const f of r.faults) this.counter.fault(f.id);
    this.counter.update(r.metric, t);
    const ev = this.counter.lastEvent;
    if (ev?.type === 'rep') {
      this.lastGood = ev.good;
      cue = ev.good
        ? { id: `good${this.counter.reps}`, text: `${this.counter.reps}. Bagus!`, level: 'good' }
        : { id: `rep${this.counter.reps}`, text: `${this.counter.reps}. ${this.faultText(ev.faults[0])}`, level: 'fix' };
      cue = this.say(cue, t, true);
    } else if (ev?.type === 'partial') {
      cue = this.say({ id: `partial${t}`, text: this.partialText(), level: 'fix' }, t, true);
    } else if (ev?.type === 'short-hold') {
      cue = this.say({ id: `hold${t}`, text: this.holdText(), level: 'fix' }, t, true);
    } else if (r.faults.length) {
      cue = this.say({ id: r.faults[0].id, text: r.faults[0].text, level: 'fix' }, t);
    } else {
      cue = this.say(null, t);
    }
    return {
      ...base, reps: this.counter.reps, side: this.side, lastRepGood: this.lastGood,
      progress: this.counter.progress(r.metric), angle: r.angle ?? null, bad, inPosition: true, visible: true, cue,
    };
  }

  protected partialText() { return 'Gerakan belum penuh. Lakukan sampai ujung.'; }
  protected holdText() { return 'Tahan lebih lama di atas.'; }
  protected faultText(id?: string) { return (id && (FAULT_TEXT[id] ?? this.faultMap[id])) ?? 'Perbaiki bentuk gerakan.'; }
  protected faultMap: Record<string, string> = {};

  /** Keeps a cue on screen for a minimum time so the text doesn't flicker. */
  private say(c: Cue | null, t: number, force = false): Cue | null {
    if (c && (force || !this.lastCue || t > this.cueUntil || this.lastCue.level !== 'fix')) {
      if (c.id !== this.lastCue?.id) { this.lastCue = c; this.cueUntil = t + (c.level === 'good' ? 1400 : 2200); }
      return this.lastCue;
    }
    if (t < this.cueUntil) return this.lastCue;
    this.lastCue = null;
    return null;
  }
}

// ---------------------------------------------------------------- exercises

const SIDE_SETUP = 'Letakkan HP berdiri di lantai, sekitar 2 sampai 3 meter di samping badan Anda. Seluruh badan, dari kepala sampai kaki, harus masuk layar.';

class PushUp extends Analyzer {
  spec = { id: 'pushup', camera: 'side' as const, setup: SIDE_SETUP, start: 'Ambil posisi push-up, badan menyamping ke kamera.' };
  protected counter = new RepCounter({ restHigh: true, target: 95, rest: 155, minLeaveMs: 700 });
  protected faultMap = { sag: 'Pinggul turun. Kencangkan perut.', pike: 'Pinggul terlalu tinggi. Luruskan badan.' };
  protected partialText() { return 'Turun lebih dalam, dada hampir ke lantai.'; }
  protected step(lm: Lm[], a: number) {
    const p = this.pts(lm, a);
    const horizontal = tiltFromHorizontal(p.sh, p.an) < 35;
    if (!horizontal) return { metric: null, inPosition: false, faults: [] };
    const elbow = this.smooth('el', angle(p.sh, p.el, p.wr));
    const body = this.smooth('body', angle(p.sh, p.hip, p.an));
    const faults = [];
    if (body < 160) {
      const sag = belowLine(p.hip, p.sh, p.an) > 0;
      faults.push(sag ? { id: 'sag', text: this.faultMap.sag, joints: [p.ids.hip] } : { id: 'pike', text: this.faultMap.pike, joints: [p.ids.hip] });
    }
    return { metric: elbow, inPosition: true, faults, angle: { joint: p.ids.el, deg: elbow } };
  }
}

class PikePushUp extends Analyzer {
  spec = { id: 'pike', camera: 'side' as const, setup: SIDE_SETUP, start: 'Angkat pinggul tinggi, badan membentuk huruf V terbalik.' };
  protected counter = new RepCounter({ restHigh: true, target: 105, rest: 150, minLeaveMs: 600 });
  protected faultMap = { flat: 'Angkat pinggul lebih tinggi.' };
  protected partialText() { return 'Turunkan kepala lebih dekat ke lantai.'; }
  protected step(lm: Lm[], a: number) {
    const p = this.pts(lm, a);
    const hipHigh = p.hip.y < p.sh.y - 0.02;
    if (!hipHigh) return { metric: null, inPosition: false, faults: [], positionHint: this.spec.start };
    const elbow = this.smooth('el', angle(p.sh, p.el, p.wr));
    const hipAngle = this.smooth('hip', angle(p.sh, p.hip, p.an));
    const faults = hipAngle > 115 ? [{ id: 'flat', text: this.faultMap.flat, joints: [p.ids.hip] }] : [];
    return { metric: elbow, inPosition: true, faults, angle: { joint: p.ids.el, deg: elbow } };
  }
}

class Dips extends Analyzer {
  spec = { id: 'dips', camera: 'side' as const, setup: SIDE_SETUP, start: 'Bertumpu di tepi kursi, lengan lurus, badan tegak.' };
  protected counter = new RepCounter({ restHigh: true, target: 100, rest: 150, minLeaveMs: 600 });
  protected faultMap = { deep: 'Jangan terlalu dalam, jaga bahu.', lean: 'Badan tegak, tetap dekat kursi.' };
  protected partialText() { return 'Turun sampai lengan atas sejajar lantai.'; }
  protected step(lm: Lm[], a: number) {
    const p = this.pts(lm, a);
    const torsoTilt = 90 - tiltFromHorizontal(p.sh, p.hip);
    if (torsoTilt > 45 || p.hip.y < p.sh.y) return { metric: null, inPosition: false, faults: [] };
    const elbow = this.smooth('el', angle(p.sh, p.el, p.wr));
    const faults = [];
    if (elbow < 65) faults.push({ id: 'deep', text: this.faultMap.deep, joints: [p.ids.sh, p.ids.el] });
    if (torsoTilt > 30) faults.push({ id: 'lean', text: this.faultMap.lean, joints: [p.ids.hip] });
    return { metric: elbow, inPosition: true, faults, angle: { joint: p.ids.el, deg: elbow } };
  }
}

class InvertedRow extends Analyzer {
  spec = { id: 'inverted_row', camera: 'side' as const, setup: SIDE_SETUP, start: 'Berbaring di bawah meja, pegang tepi, badan lurus.' };
  protected counter = new RepCounter({ restHigh: true, target: 90, rest: 150, minReturnMs: 600 });
  protected faultMap = { sag: 'Pinggul turun. Badan lurus seperti papan.' };
  protected partialText() { return 'Tarik dada lebih dekat ke meja.'; }
  protected step(lm: Lm[], a: number) {
    const p = this.pts(lm, a);
    if (tiltFromHorizontal(p.sh, p.an) > 50 || p.wr.y > p.sh.y) return { metric: null, inPosition: false, faults: [] };
    const elbow = this.smooth('el', angle(p.sh, p.el, p.wr));
    const body = this.smooth('body', angle(p.sh, p.hip, p.an));
    const faults = body < 160 ? [{ id: 'sag', text: this.faultMap.sag, joints: [p.ids.hip] }] : [];
    return { metric: elbow, inPosition: true, faults, angle: { joint: p.ids.el, deg: elbow } };
  }
}

class BackpackRow extends Analyzer {
  spec = { id: 'backpack_row', camera: 'side' as const, setup: SIDE_SETUP, start: 'Satu tangan dan lutut di kursi, punggung datar, lengan lain lurus ke bawah.' };
  protected counter = new RepCounter({ restHigh: true, target: 95, rest: 150, minReturnMs: 600 });
  protected faultMap = { back: 'Punggung lebih datar, sejajar lantai.' };
  protected partialText() { return 'Tarik siku lebih tinggi, ke arah pinggang.'; }
  protected step(lm: Lm[], a: number) {
    const p = this.pts(lm, a);
    const torso = tiltFromHorizontal(p.sh, p.hip);
    if (torso > 55) return { metric: null, inPosition: false, faults: [] };
    const elbow = this.smooth('el', angle(p.sh, p.el, p.wr));
    const faults = torso > 35 ? [{ id: 'back', text: this.faultMap.back, joints: [p.ids.sh, p.ids.hip] }] : [];
    return { metric: elbow, inPosition: true, faults, angle: { joint: p.ids.el, deg: elbow } };
  }
}

class LateralRaise extends Analyzer {
  spec = { id: 'lateral_raise', camera: 'front' as const, setup: 'Letakkan HP setinggi dada, sekitar 2 meter di depan Anda. Hadap kamera. Badan dari kepala sampai lutut harus terlihat.', start: 'Berdiri tegak menghadap kamera, botol di samping badan.' };
  protected counter = new RepCounter({ restHigh: false, target: 72, rest: 30, minReturnMs: 700 });
  protected faultMap = {
    high: 'Berhenti setinggi bahu.', uneven: 'Angkat kedua lengan sama tinggi.',
    shrug: 'Turunkan bahu, jauhkan dari telinga.', sway: 'Jangan ayun badan.', bent: 'Siku hampir lurus, cukup sedikit tekuk.',
  };
  protected sideJoints() { return [P.lSh, P.lEl, P.lWr, P.lHip]; }
  protected partialText() { return 'Angkat sampai setinggi bahu.'; }
  protected step(lm: Lm[], a: number) {
    const g = this.pts(lm, a).all;
    const L = { sh: g(P.lSh), el: g(P.lEl), wr: g(P.lWr), hip: g(P.lHip), ear: g(P.lEar) };
    const R = { sh: g(P.rSh), el: g(P.rEl), wr: g(P.rWr), hip: g(P.rHip), ear: g(P.rEar) };
    const shW = dist(L.sh, R.sh);
    const torsoTilt = 90 - tiltFromHorizontal(mid(L.hip, R.hip), mid(L.sh, R.sh));
    if (torsoTilt > 25 || shW < 0.05) return { metric: null, inPosition: false, faults: [], positionHint: this.spec.start };
    const aL = this.smooth('aL', angle(L.hip, L.sh, L.wr));
    const aR = this.smooth('aR', angle(R.hip, R.sh, R.wr));
    const m = (aL + aR) / 2;
    const faults = [];
    // Baselines taken while resting with arms down.
    const shrug = ((L.sh.y - L.ear.y) + (R.sh.y - R.ear.y)) / 2 / shW;
    if (m < 25) { this.baseline.set('shrug', this.smooth('bShrug', shrug, 0.1)); this.baseline.set('tilt', this.smooth('bTilt', torsoTilt, 0.1)); }
    const b = this.baseline.get('shrug');
    if (m > 105) faults.push({ id: 'high', text: this.faultMap.high, joints: [P.lWr, P.rWr] });
    if (m > 50 && Math.abs(aL - aR) > 20) faults.push({ id: 'uneven', text: this.faultMap.uneven, joints: [aL < aR ? P.lWr : P.rWr] });
    if (m > 50 && b !== undefined && shrug < b * 0.72) faults.push({ id: 'shrug', text: this.faultMap.shrug, joints: [P.lSh, P.rSh] });
    const bt = this.baseline.get('tilt');
    if (bt !== undefined && torsoTilt - bt > 10) faults.push({ id: 'sway', text: this.faultMap.sway, joints: [P.lHip, P.rHip] });
    if (m > 50 && Math.min(angle(L.sh, L.el, L.wr), angle(R.sh, R.el, R.wr)) < 130) faults.push({ id: 'bent', text: this.faultMap.bent, joints: [P.lEl, P.rEl] });
    return { metric: m, inPosition: true, faults, angle: { joint: P.lSh, deg: aL } };
  }
}

class Ytw extends Analyzer {
  spec = { id: 'ytw', camera: 'side' as const, setup: SIDE_SETUP, start: 'Tengkurap, badan menyamping ke kamera, lengan di lantai.' };
  protected counter = new RepCounter({ restHigh: false, target: 0.1, rest: 0.035, holdMs: 800 });
  protected partialText() { return 'Angkat lengan lebih tinggi dari lantai.'; }
  protected holdText() { return 'Tahan 1 detik di atas.'; }
  protected step(lm: Lm[], a: number) {
    const p = this.pts(lm, a);
    if (tiltFromHorizontal(p.sh, p.hip) > 30) return { metric: null, inPosition: false, faults: [] };
    const torso = dist(p.sh, p.hip) || 1;
    const lift = this.smooth('lift', (p.sh.y - p.wr.y) / torso + 0.0);
    return { metric: lift, inPosition: true, faults: [], angle: null };
  }
}

class Curl extends Analyzer {
  spec = { id: 'curl', camera: 'side' as const, setup: 'Letakkan HP setinggi pinggang, sekitar 2 meter di samping Anda. Kepala sampai lutut harus terlihat.', start: 'Berdiri tegak menyamping ke kamera, lengan lurus ke bawah.' };
  protected counter = new RepCounter({ restHigh: true, target: 60, rest: 145, minReturnMs: 800 });
  protected faultMap = { drift: 'Siku tetap di samping badan.', swing: 'Jangan ayun punggung.' };
  protected partialText() { return 'Tekuk siku sampai beban dekat bahu.'; }
  protected step(lm: Lm[], a: number) {
    const p = this.pts(lm, a);
    const tilt = 90 - tiltFromHorizontal(p.hip, p.sh);
    if (tilt > 30) return { metric: null, inPosition: false, faults: [] };
    const elbow = this.smooth('el', angle(p.sh, p.el, p.wr));
    const drift = angle(p.hip, p.sh, p.el);
    if (elbow > 140) this.baseline.set('tilt', this.smooth('bTilt', tilt, 0.1));
    const faults = [];
    if (drift > 28) faults.push({ id: 'drift', text: this.faultMap.drift, joints: [p.ids.el] });
    const bt = this.baseline.get('tilt');
    if (bt !== undefined && Math.abs(tilt - bt) > 12) faults.push({ id: 'swing', text: this.faultMap.swing, joints: [p.ids.hip, p.ids.sh] });
    return { metric: elbow, inPosition: true, faults, angle: { joint: p.ids.el, deg: elbow } };
  }
}

class Superman extends Analyzer {
  spec = { id: 'superman', camera: 'side' as const, setup: SIDE_SETUP, start: 'Tengkurap, badan menyamping ke kamera, lengan lurus ke depan.' };
  protected counter = new RepCounter({ restHigh: false, target: 14, rest: 6, holdMs: 1800 });
  protected faultMap = { legs: 'Angkat kaki juga, bersamaan dengan dada.' };
  protected partialText() { return 'Angkat dada dan kaki lebih tinggi.'; }
  protected holdText() { return 'Tahan 2 detik di atas.'; }
  protected step(lm: Lm[], a: number) {
    const p = this.pts(lm, a);
    if (tiltFromHorizontal(p.sh, p.an) > 35) return { metric: null, inPosition: false, faults: [] };
    const arch = this.smooth('arch', 180 - angle(p.sh, p.hip, p.an));
    const legLift = (p.hip.y - p.an.y) / (dist(p.hip, p.an) || 1);
    const faults = arch > 10 && legLift < 0.04 ? [{ id: 'legs', text: this.faultMap.legs, joints: [p.ids.an] }] : [];
    return { metric: arch, inPosition: true, faults, angle: { joint: p.ids.hip, deg: 180 - arch } };
  }
}

const REGISTRY: Record<string, () => Analyzer> = {
  pushup: () => new PushUp(), pike: () => new PikePushUp(), dips: () => new Dips(),
  inverted_row: () => new InvertedRow(), backpack_row: () => new BackpackRow(),
  lateral_raise: () => new LateralRaise(), ytw: () => new Ytw(), curl: () => new Curl(), superman: () => new Superman(),
};

export const createAnalyzer = (id: string) => (REGISTRY[id] ?? REGISTRY.pushup)();

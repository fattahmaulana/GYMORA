/* Synthetic-pose tests for the exercise analyzers. Run: npm run test:vision */
import { createAnalyzer, type Lm } from '../src/vision/analyzers';
import { pushupPose, curlPose, lateralPose, supermanPose, dipsPose } from '../src/vision/poses';


/** Plays keyframes [value, ms] through a pose builder at 30 fps. */
function run(id: string, build: (v: number) => Lm[], keys: [number, number][], eased = false) {
  const an = createAnalyzer(id);
  let t = 0; const cues = new Set<string>(); let out = an.update(build(keys[0][0]), 1, t);
  for (let k = 1; k < keys.length; k++) {
    const [from] = keys[k - 1]; const [to, ms] = keys[k];
    const n = Math.max(1, Math.round(ms / 33));
    for (let i = 1; i <= n; i++) {
      t += 33;
      const k = i / n;
      const e = eased ? (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2) : k; // human-like ease in-out
      out = an.update(build(from + (to - from) * e), 1, t);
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

// Human-like (eased) movement: slow start, fast middle, slow end
r = run('pushup', (v) => pushupPose(v), reps(3, 2000, 1000), true);
check('push-up eased: 2 s lowering not flagged as fast', r.reps === 3 && r.good === true && !has(r.cues, 'lebih pelan'), r);
r = run('pushup', (v) => pushupPose(v), reps(2, 350, 900), true);
check('push-up eased: 0.35 s lowering flagged', r.reps === 2 && has(r.cues, 'lebih pelan'), r);
r = run('curl', (v) => curlPose(v), reps(3, 1000, 1600, 45, 170), true);
check('curl eased: controlled return not flagged', r.reps === 3 && r.good === true, r);
r = run('lateral_raise', (v) => lateralPose(v), reps(3, 1200, 1300, 85, 10), true);
check('lateral eased: 3 good reps', r.reps === 3 && r.good === true, r);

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

r = run('superman', (v) => supermanPose(v), [[0, 300], [22, 600], [22, 2200], [0, 600], [22, 600], [22, 2200], [0, 600]]);
check('superman: 2 holds of 2 s counted', r.reps === 2, r);
r = run('superman', (v) => supermanPose(v), [[0, 300], [22, 600], [22, 500], [0, 600]]);
check('superman: short hold not counted + hold cue', r.reps === 0 && has(r.cues, 'Tahan 2 detik'), r);
r = run('superman', (v) => supermanPose(v, 0), [[0, 300], [22, 600], [22, 2200], [0, 600]]);
check('superman: legs not lifted flagged', has(r.cues, 'Angkat kaki'), r);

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

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { X, ScanEye, Minus, Plus, Pause, Play, SkipForward, ShieldAlert, ChevronDown, Check as CheckIcon, Flame, Timer, Layers } from 'lucide-react';
import { EXERCISES, WARMUP } from '../data/program';
import { BodyMap } from '../components/BodyMap';
import { Check, Ring, Sheet, TopBar } from '../components/ui';
import { useApp } from '../lib/store';
import { useNav } from '../nav';
import { programWeek, repLabel, setsFor } from '../lib/program';
import { fmtTime, todayKey } from '../lib/date';
import { cancelRestEnd, keepAwake, scheduleRestEnd, tap } from '../lib/native';

const Coach = lazy(() => import('../vision/Coach'));

type Phase = 'warmup' | 'work' | 'rest' | 'done';

export default function Session() {
  const { pop, push, toast } = useNav();
  const s = useApp();
  const week = programWeek(s.profile.startDate);
  const restSec = s.profile.restSec;
  const plan = useMemo(() => EXERCISES.map((e) => ({ e, sets: setsFor(e, week) })), [week]);

  const [phase, setPhase] = useState<Phase>('warmup');
  const [warm, setWarm] = useState<number[]>([]);
  const [ex, setEx] = useState(0);
  const [set, setSet] = useState(0);
  const [logs, setLogs] = useState<number[][]>(() => plan.map(() => []));
  const [reps, setReps] = useState(plan[0].e.reps[1]);
  const [bump, setBump] = useState(0);
  const [showHow, setShowHow] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [coach, setCoach] = useState(false);
  const startedAt = useRef(Date.now());

  // Rest timer state (timestamp based so it survives tab throttling)
  const [endAt, setEndAt] = useState(0);
  const [paused, setPaused] = useState<number | null>(null);
  const [total, setTotal] = useState(restSec);
  const [now, setNow] = useState(Date.now());

  useEffect(() => { keepAwake(true); return () => { keepAwake(false); cancelRestEnd(); }; }, []);

  useEffect(() => {
    if (phase !== 'rest' || paused !== null) return;
    const t = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(t);
  }, [phase, paused]);

  const remainingMs = paused ?? Math.max(0, endAt - now);
  const remaining = Math.ceil(remainingMs / 1000);

  const nextPos = () => (set + 1 < plan[ex].sets ? { ex, set: set + 1 } : { ex: ex + 1, set: 0 });

  useEffect(() => {
    if (phase === 'rest' && paused === null && endAt && now >= endAt) {
      tap('success');
      const n = nextPos();
      setEx(n.ex); setSet(n.set);
      setReps(logs[n.ex][n.set - 1] ?? plan[n.ex].e.reps[1]);
      setPhase('work');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, phase, paused, endAt]);

  const startRest = (sec: number) => {
    setTotal(sec); setEndAt(Date.now() + sec * 1000); setNow(Date.now()); setPaused(null);
    scheduleRestEnd(sec); setPhase('rest');
  };

  const completeSet = () => {
    tap('medium');
    const next = logs.map((l, i) => (i === ex ? [...l.slice(0, set), reps] : l));
    setLogs(next);
    const last = ex === plan.length - 1 && set === plan[ex].sets - 1;
    if (last) { setPhase('done'); return; }
    startRest(restSec);
  };

  const adjust = (d: number) => {
    if (paused !== null) { setPaused(Math.max(0, paused + d * 1000)); return; }
    setEndAt(endAt + d * 1000); setTotal(Math.max(total + d, 1));
    scheduleRestEnd(Math.max(0, Math.ceil((endAt + d * 1000 - Date.now()) / 1000)));
  };
  const togglePause = () => {
    tap();
    if (paused === null) { setPaused(Math.max(0, endAt - Date.now())); cancelRestEnd(); }
    else { setEndAt(Date.now() + paused); setNow(Date.now()); scheduleRestEnd(Math.ceil(paused / 1000)); setPaused(null); }
  };
  const skipRest = () => { setEndAt(Date.now()); setNow(Date.now()); setPaused(null); cancelRestEnd(); };

  const save = (stoppedEarly: boolean) => {
    s.addSession({
      date: todayKey(), startedAt: startedAt.current, stoppedEarly,
      durationSec: Math.round((Date.now() - startedAt.current) / 1000),
      exercises: plan.map((p, i) => ({ id: p.e.id, reps: logs[i] })).filter((x) => x.reps.length),
    });
  };

  const stopUnwell = () => {
    tap('medium');
    if (logs.some((l) => l.length)) save(true);
    pop();
    push({ name: 'symptoms', openForm: true, exerciseId: plan[ex].e.id });
  };

  const cur = plan[ex];
  const n = nextPos();
  const totalReps = logs.flat().reduce((a, b) => a + b, 0);
  const totalSets = logs.flat().length;
  const mins = Math.max(1, Math.round((Date.now() - startedAt.current) / 60000));

  const close = (
    <button className="icon-btn" onClick={() => (phase === 'done' ? pop() : setConfirmExit(true))} aria-label="Tutup sesi"><X size={20} /></button>
  );

  const unwellBtn = (
    <button className="btn btn-danger btn-block" onClick={stopUnwell}><ShieldAlert size={18} /> Berhenti, saya tidak enak badan</button>
  );

  return (
    <div className="stack-lg" style={{ minHeight: '100%' }}>
      <TopBar
        left={<div><p className="eyebrow" style={{ margin: 0 }}>Sesi latihan</p><p className="h-3 num" style={{ marginTop: 2 }}>{phase === 'warmup' ? 'Pemanasan' : phase === 'done' ? 'Selesai' : `Gerakan ${ex + 1} / ${plan.length}`}</p></div>}
        right={close}
      />
      {phase !== 'warmup' && phase !== 'done' && (
        <div className="bar" style={{ height: 4, marginTop: -8 }}><i style={{ transform: `scaleX(${(logs.flat().length) / plan.reduce((a, p) => a + p.sets, 0)})` }} /></div>
      )}

      {phase === 'warmup' && (
        <div key="w" className="stack-lg enter">
          <div>
            <h1 className="h-display">5 menit pemanasan.</h1>
            <p className="muted" style={{ marginTop: 8 }}>Sendi yang hangat lebih aman dan lebih kuat. Centang tiap gerakan.</p>
          </div>
          <div className="card list" style={{ padding: '4px 16px' }}>
            {WARMUP.map((w, i) => (
              <button key={w} className="list-item" onClick={() => { tap(); setWarm(warm.includes(i) ? warm.filter((x) => x !== i) : [...warm, i]); }} aria-pressed={warm.includes(i)}>
                <Check on={warm.includes(i)} /><span style={{ color: warm.includes(i) ? 'var(--text-2)' : undefined }}>{w}</span>
              </button>
            ))}
          </div>
          <button className="btn btn-primary btn-block" onClick={() => { tap(); setPhase('work'); }}>
            {warm.length === WARMUP.length ? 'Mulai gerakan pertama' : 'Lewati, saya sudah pemanasan'}
          </button>
          {unwellBtn}
        </div>
      )}

      {phase === 'work' && (
        <div key={`w${ex}-${set}`} className="stack-lg enter">
          <div className="row" style={{ alignItems: 'center', gap: 16 }}>
            <div className="ex-thumb" style={{ width: 72, height: 84 }}><BodyMap primary={cur.e.primary} secondary={cur.e.secondary} view="auto" crop height={84} /></div>
            <div style={{ minWidth: 0 }}>
              <h1 className="h-2" style={{ fontSize: 26 }}>{cur.e.name}</h1>
              <p className="muted small num" style={{ margin: '4px 0 0' }}>Target {repLabel(cur.e)}{cur.e.hold ? `, ${cur.e.hold}` : ''}</p>
            </div>
          </div>

          <div className="card" style={{ padding: '6px 16px' }}>
            <div className="between" style={{ padding: '10px 0 4px' }}><h2 className="h-3">Daftar set</h2><span className="muted small num">{logs[ex].length} dari {cur.sets}</span></div>
            <div className="list">
              {Array.from({ length: cur.sets }, (_, i) => {
                const done = logs[ex][i] !== undefined;
                const active = i === set;
                return (
                  <div key={i} className="list-item" style={{ minHeight: 48, padding: '10px 0' }}>
                    <Check on={done} />
                    <span className="num" style={{ flex: 1, fontWeight: active ? 650 : 450, color: active ? 'var(--text)' : done ? 'var(--text-2)' : 'var(--text-3)' }}>Set {i + 1}</span>
                    <span className="num small" style={{ color: done ? 'var(--text-2)' : 'var(--text-3)' }}>{done ? `${logs[ex][i]} ulangan` : active ? 'Sekarang' : '-'}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <p className="muted small" style={{ margin: '0 0 8px 4px' }}>Ulangan yang berhasil{cur.e.perSide ? ' (per sisi)' : ''}</p>
            <div className="stepper">
              <button onClick={() => { tap(); setReps(Math.max(0, reps - 1)); setBump(bump + 1); }} aria-label="Kurangi"><Minus size={22} /></button>
              <span key={bump} className="v bump" aria-live="polite">{reps}</span>
              <button onClick={() => { tap(); setReps(Math.min(99, reps + 1)); setBump(bump + 1); }} aria-label="Tambah"><Plus size={22} /></button>
            </div>
          </div>

          <button className="btn btn-secondary btn-block" onClick={() => { tap(); setCoach(true); }}><ScanEye size={18} /> Hitung otomatis dengan kamera</button>
          <button className="btn btn-primary btn-block" onClick={completeSet}><CheckIcon size={18} /> Selesai set {set + 1}</button>

          <div className="card" style={{ padding: 0 }}>
            <button className="between" style={{ width: '100%', padding: 16 }} onClick={() => setShowHow(!showHow)} aria-expanded={showHow}>
              <span className="h-3">Cara melakukan</span>
              <ChevronDown size={18} style={{ transform: `rotate(${showHow ? 180 : 0}deg)`, transition: 'transform var(--t-std) var(--ease)' }} />
            </button>
            {showHow && (
              <ol className="steps enter" style={{ padding: '0 16px 16px' }}>
                {cur.e.steps.map((st, i) => <li key={i}><span className="step-n num">{i + 1}</span><span className="small" style={{ paddingTop: 4 }}>{st}</span></li>)}
              </ol>
            )}
          </div>
          {unwellBtn}
        </div>
      )}

      {phase === 'rest' && (
        <div key="r" className="stack-lg enter" style={{ alignItems: 'center' }}>
          <div style={{ paddingTop: 8 }}>
            <Ring progress={remainingMs / (total * 1000)} pulse={remaining <= 3 && remaining > 0 && paused === null}>
              <span className="ring-time">{fmtTime(remaining)}</span>
              <span className="ring-label">{paused !== null ? 'Dijeda' : 'Istirahat'}</span>
            </Ring>
          </div>
          <div className="row" style={{ gap: 20 }}>
            <button className="icon-btn" style={{ width: 56, height: 56, borderRadius: 28 }} onClick={() => adjust(-15)} aria-label="Kurangi 15 detik"><span className="small num" style={{ fontWeight: 700 }}>-15</span></button>
            <button className="icon-btn" style={{ width: 72, height: 72, borderRadius: 36, background: 'var(--accent)', color: 'var(--accent-ink)', border: 0 }} onClick={togglePause} aria-label={paused !== null ? 'Lanjutkan' : 'Jeda'}>
              {paused !== null ? <Play size={26} fill="currentColor" /> : <Pause size={26} fill="currentColor" />}
            </button>
            <button className="icon-btn" style={{ width: 56, height: 56, borderRadius: 28 }} onClick={() => adjust(15)} aria-label="Tambah 15 detik"><span className="small num" style={{ fontWeight: 700 }}>+15</span></button>
          </div>
          <div className="card" style={{ width: '100%' }}>
            <p className="eyebrow" style={{ margin: 0 }}>Berikutnya</p>
            <div className="between" style={{ marginTop: 6 }}>
              <div>
                <h2 className="h-3">{plan[n.ex].e.name}</h2>
                <p className="muted small num" style={{ margin: '2px 0 0' }}>Set {n.set + 1} dari {plan[n.ex].sets} · {repLabel(plan[n.ex].e)}</p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={skipRest}><SkipForward size={16} /> Lewati</button>
            </div>
          </div>
          <div style={{ width: '100%' }}>{unwellBtn}</div>
        </div>
      )}

      {phase === 'done' && (
        <div key="d" className="stack-lg enter">
          <div style={{ paddingTop: 12 }}>
            <div style={{ width: 64, height: 64, borderRadius: 22, background: 'var(--accent)', display: 'grid', placeItems: 'center', color: 'var(--accent-ink)' }}><CheckIcon size={32} strokeWidth={2.5} /></div>
            <h1 className="h-display" style={{ marginTop: 16 }}>Sesi selesai.</h1>
            <p className="muted" style={{ marginTop: 8 }}>Sekarang makan dalam 1 sampai 2 jam. Otot butuh protein dan kalori untuk tumbuh.</p>
          </div>
          <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
            <Stat icon={<Layers size={16} />} v={totalSets} l="set" />
            <Stat icon={<Flame size={16} />} v={totalReps} l="ulangan" />
            <Stat icon={<Timer size={16} />} v={mins} l="menit" />
          </div>
          <div className="card list" style={{ padding: '4px 16px' }}>
            {plan.map((p, i) => (
              <div key={p.e.id} className="list-item between" style={{ minHeight: 48 }}>
                <span className="small">{p.e.name}</span>
                <span className="muted small num">{logs[i].length ? logs[i].join(' · ') : '-'}</span>
              </div>
            ))}
          </div>
          <button className="btn btn-primary btn-block" onClick={() => { save(false); tap('success'); pop(); toast('Sesi tersimpan'); }}>Simpan sesi</button>
        </div>
      )}

      {coach && (
        <Suspense fallback={null}>
          <Coach exercise={cur.e} target={cur.e.reps[1]} onClose={() => setCoach(false)}
            onDone={(n) => { if (n > 0) { setReps(n); setBump(bump + 1); } }} onUnwell={stopUnwell} />
        </Suspense>
      )}

      <Sheet open={confirmExit} onClose={() => setConfirmExit(false)} label="Akhiri sesi">
        <h2 className="h-2">Akhiri sesi sekarang?</h2>
        <p className="muted" style={{ marginTop: 6 }}>Set yang sudah selesai bisa disimpan.</p>
        <div className="stack" style={{ marginTop: 16 }}>
          <button className="btn btn-primary btn-block" onClick={() => setConfirmExit(false)}>Lanjutkan latihan</button>
          {totalSets > 0 && <button className="btn btn-secondary btn-block" onClick={() => { save(true); pop(); toast('Progres tersimpan'); }}>Simpan dan akhiri</button>}
          <button className="btn btn-danger btn-block" onClick={pop}>Akhiri tanpa menyimpan</button>
        </div>
      </Sheet>
    </div>
  );
}

function Stat({ icon, v, l }: { icon: React.ReactNode; v: number; l: string }) {
  return (
    <div className="card" style={{ padding: 14 }}>
      <span className="muted">{icon}</span>
      <div className="stat-v" style={{ fontSize: 24, marginTop: 6 }}>{v}</div>
      <p className="muted xs" style={{ margin: 0 }}>{l}</p>
    </div>
  );
}

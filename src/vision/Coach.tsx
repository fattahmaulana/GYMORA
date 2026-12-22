import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Camera, Video, Volume2, VolumeX, SwitchCamera, Check, ShieldAlert, Smartphone, Loader, PlayCircle } from 'lucide-react';
import type { Exercise } from '../data/program';
import { CONNECTIONS, createAnalyzer, type Analyzer, type Output } from './analyzers';
import { loadPose, speak } from './pose';
import { createDemo } from './demo';
import { EXERCISES } from '../data/program';
import { tap, keepAwake } from '../lib/native';
import { repLabel } from '../lib/program';

type Stage = 'intro' | 'loading' | 'running' | 'error';

interface Props {
  exercise: Exercise;
  target?: number;
  onClose: () => void;
  onDone?: (reps: number) => void;
  onUnwell?: () => void;
}

export default function Coach({ exercise, target, onClose, onDone, onUnwell }: Props) {
  const [stage, setStage] = useState<Stage>('intro');
  const [error, setError] = useState('');
  const [out, setOut] = useState<Output | null>(null);
  const [voiceOn, setVoiceOn] = useState(true);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [source, setSource] = useState<'camera' | 'file' | 'demo'>('camera');
  const [demoLabel, setDemoLabel] = useState('');
  const [demoName, setDemoName] = useState('');
  const [fps, setFps] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const analyzer = useRef<Analyzer>(createAnalyzer(exercise.id));
  const stream = useRef<MediaStream | null>(null);
  const raf = useRef(0);
  const lastSpoken = useRef('');
  const voiceRef = useRef(voiceOn); voiceRef.current = voiceOn;
  const spec = analyzer.current.spec;
  const mirrored = source === 'camera' && facing === 'user';
  const isDemo = source === 'demo';

  const stopStream = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => () => { cancelAnimationFrame(raf.current); stopStream(); keepAwake(false); window.speechSynthesis?.cancel(); }, []);

  function startDemo() {
    cancelAnimationFrame(raf.current); stopStream();
    const demo = createDemo(exercise.id);
    setSource('demo'); setDemoName(EXERCISES.find((e) => e.id === demo.exercise)?.name ?? '');
    analyzer.current = createAnalyzer(demo.exercise);
    lastSpoken.current = '';
    setStage('running');
    const t0 = performance.now();
    let loopNo = 0, frames = 0, fpsT = t0, lastUi = 0, lastReps = 0, label = '';
    const tick = () => {
      raf.current = requestAnimationFrame(tick);
      const now = performance.now();
      const n = Math.floor((now - t0) / demo.duration);
      if (n !== loopNo) { loopNo = n; analyzer.current = createAnalyzer(demo.exercise); }
      const f = demo.frame(now - t0);
      const o = analyzer.current.update(f.lm, 1, now);
      draw(f.lm, o, true);
      if (f.label !== label) { label = f.label; setDemoLabel(label); }
      frames++;
      if (now - fpsT > 1000) { setFps(Math.round((frames * 1000) / (now - fpsT))); frames = 0; fpsT = now; }
      if (now - lastUi > 66 || o.reps !== lastReps) { lastUi = now; lastReps = o.reps; setOut(o); }
      if (o.cue && o.cue.id !== lastSpoken.current) {
        lastSpoken.current = o.cue.id;
        if (voiceRef.current && o.cue.level !== 'info') speak(o.cue.text);
      }
    };
    tick();
  }

  async function start(src: 'camera' | 'file', file?: File, face = facing) {
    setSource(src); setStage('loading'); setError('');
    cancelAnimationFrame(raf.current); stopStream();
    try {
      const v = video.current!;
      if (src === 'camera') {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('nocam');
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false });
        stream.current = s; v.srcObject = s; v.removeAttribute('src');
      } else if (file) {
        v.srcObject = null; v.src = URL.createObjectURL(file); v.loop = true;
      }
      v.muted = true; v.playsInline = true;
      const [pose] = await Promise.all([loadPose(), v.play()]);
      analyzer.current = createAnalyzer(exercise.id);
      keepAwake(true);
      setStage('running');
      let lastTs = -1, frames = 0, fpsT = performance.now(), lastUi = 0, lastReps = 0;
      const loop = () => {
        raf.current = requestAnimationFrame(loop);
        if (v.readyState < 2 || v.currentTime === lastTs) return;
        lastTs = v.currentTime;
        const now = performance.now();
        const res = pose.detectForVideo(v, now);
        const lm = res.landmarks?.[0] ?? null;
        const aspect = v.videoWidth / (v.videoHeight || 1);
        const o = analyzer.current.update(lm, aspect, now);
        draw(lm, o);
        frames++;
        if (now - fpsT > 1000) { setFps(Math.round((frames * 1000) / (now - fpsT))); frames = 0; fpsT = now; }
        if (now - lastUi > 66 || o.reps !== lastReps) { lastUi = now; lastReps = o.reps; setOut(o); }
        if (o.cue && o.cue.id !== lastSpoken.current) {
          lastSpoken.current = o.cue.id;
          if (o.cue.level === 'good') tap('success'); else if (o.cue.level === 'fix') tap('medium');
          if (voiceRef.current && o.cue.level !== 'info') speak(o.cue.text);
        }
      };
      loop();
    } catch (e) {
      const name = (e as { name?: string; message?: string })?.name ?? '';
      const msg = (e as Error)?.message ?? '';
      stopStream();
      setError(
        name === 'NotAllowedError' || name === 'SecurityError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan aplikasi, lalu coba lagi.'
        : name === 'NotFoundError' || msg === 'nocam' ? 'Kamera tidak ditemukan atau tidak tersedia di tampilan ini. Coba di aplikasi Android, atau pilih video dari galeri.'
        : 'Model pendeteksi gerakan gagal dimuat. Pastikan aplikasi versi terbaru, atau sambungkan internet sekali untuk mengunduhnya.',
      );
      setStage('error');
    }
  }

  function draw(lm: { x: number; y: number; visibility?: number }[] | null, o: Output, demo = false) {
    const c = canvas.current, v = video.current; if (!c || !v) return;
    const cw = demo ? 720 : v.videoWidth, ch = demo ? 720 : v.videoHeight;
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    const g = c.getContext('2d')!; g.clearRect(0, 0, c.width, c.height);
    if (demo) {
      // A simple room so the moving skeleton reads as a person on a floor.
      const bg = g.createLinearGradient(0, 0, 0, ch);
      bg.addColorStop(0, '#16181c'); bg.addColorStop(1, '#0d0e11');
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1;
      for (let x = 0; x <= cw; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, ch); g.stroke(); }
      for (let y = 0; y <= ch; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(cw, y); g.stroke(); }
      const floor = (lm && Math.max(...[15, 27, 28, 16].map((i) => (lm[i]?.visibility ?? 0) > 0.5 ? lm[i].y : 0))) || 0.9;
      g.strokeStyle = 'rgba(198,244,50,0.25)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, floor * ch + 10); g.lineTo(cw, floor * ch + 10); g.stroke();
    }
    if (!lm) return;
    const W = c.width, H = c.height, s = Math.max(2, W / 220);
    const X = (x: number) => (mirrored ? 1 - x : x) * W;
    if (demo && (lm[7]?.visibility ?? 0) > 0.5) {
      g.fillStyle = 'rgba(255,255,255,0.14)'; g.strokeStyle = o.inPosition ? '#c6f432' : 'rgba(255,255,255,0.75)'; g.lineWidth = s;
      g.beginPath(); g.arc(X(lm[7].x), lm[7].y * H, s * 9, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    const bad = new Set(o.bad);
    const ok = (i: number) => (lm[i]?.visibility ?? 0) > 0.5;
    g.lineCap = 'round';
    for (const [a, b] of CONNECTIONS) {
      if (!ok(a) || !ok(b)) continue;
      const isBad = bad.has(a) || bad.has(b);
      g.strokeStyle = isBad ? '#ff5c4d' : o.inPosition ? '#c6f432' : 'rgba(255,255,255,0.75)';
      g.lineWidth = s * (isBad ? 1.6 : 1.2);
      g.beginPath(); g.moveTo(X(lm[a].x), lm[a].y * H); g.lineTo(X(lm[b].x), lm[b].y * H); g.stroke();
    }
    for (let i = 11; i <= 28; i++) {
      if (!ok(i)) continue;
      g.fillStyle = bad.has(i) ? '#ff5c4d' : '#0b0c0e';
      g.strokeStyle = bad.has(i) ? '#ff5c4d' : '#c6f432';
      g.lineWidth = s * 0.7;
      g.beginPath(); g.arc(X(lm[i].x), lm[i].y * H, s * (bad.has(i) ? 2.4 : 1.6), 0, Math.PI * 2); g.fill(); g.stroke();
    }
    if (o.angle && ok(o.angle.joint)) {
      const p = lm[o.angle.joint];
      const x = X(p.x), y = p.y * H;
      g.font = `700 ${Math.round(s * 7)}px Inter Variable, system-ui, sans-serif`;
      const txt = `${Math.round(o.angle.deg)}°`;
      const w = g.measureText(txt).width + s * 6;
      g.fillStyle = 'rgba(11,12,14,0.78)';
      g.beginPath(); g.roundRect(x + s * 4, y - s * 6, w, s * 10, s * 3); g.fill();
      g.fillStyle = '#ffffff'; g.fillText(txt, x + s * 7, y + s * 1.6);
    }
  }

  const finish = () => { tap('success'); onDone?.(out?.reps ?? 0); onClose(); };
  const host = document.querySelector('.shell') ?? document.body;
  const goal = target ?? exercise.reps[1];

  return createPortal(
    <div className="coach" role="dialog" aria-modal="true" aria-label={`Pelatih kamera, ${exercise.name}`}>
      <div className="coach-stage">
        <video ref={video} className="coach-video" style={{ transform: mirrored ? 'scaleX(-1)' : undefined, opacity: stage === 'running' ? 1 : 0 }} muted playsInline />
        <canvas ref={canvas} className="coach-canvas" />
      </div>

      <div className="coach-top">
        <button className="icon-btn coach-btn" onClick={onClose} aria-label="Tutup kamera"><X size={20} /></button>
        <div className="coach-title">
          <span className="eyebrow" style={{ color: 'rgba(255,255,255,.7)' }}>Pelatih kamera</span>
          <span className="h-3">{exercise.name}</span>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {stage === 'running' && source === 'camera' && (
            <button className="icon-btn coach-btn" aria-label="Ganti kamera" onClick={() => { const f = facing === 'user' ? 'environment' : 'user'; setFacing(f); start('camera', undefined, f); }}><SwitchCamera size={19} /></button>
          )}
          <button className="icon-btn coach-btn" aria-label={voiceOn ? 'Matikan suara' : 'Nyalakan suara'} aria-pressed={voiceOn} onClick={() => setVoiceOn(!voiceOn)}>
            {voiceOn ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>
        </div>
      </div>

      {stage === 'intro' && (
        <div className="coach-panel enter-push">
          <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
            <div className="coach-ico"><Smartphone size={22} /></div>
            <div>
              <h2 className="h-2">Atur posisi HP</h2>
              <p className="muted small" style={{ margin: '6px 0 0' }}>{spec.setup}</p>
            </div>
          </div>
          <ul className="coach-list">
            <li>Kamera {spec.camera === 'side' ? 'di samping badan, bukan di depan' : 'tepat di depan badan'}.</li>
            <li>Ruangan terang, latar tidak ramai, pakaian tidak terlalu longgar.</li>
            <li>Mulai dari posisi awal. Hitungan baru jalan setelah posisi Anda benar.</li>
            <li>Video diproses di HP ini saja dan tidak dikirim ke mana pun.</li>
          </ul>
          <button className="btn btn-primary btn-block" onClick={() => start('camera')}><Camera size={18} /> Nyalakan kamera</button>
          <div className="grid-2" style={{ gap: 8 }}>
            <button className="btn btn-secondary btn-sm" style={{ minHeight: 48 }} onClick={() => fileInput.current?.click()}><Video size={16} /> Video galeri</button>
            <button className="btn btn-secondary btn-sm" style={{ minHeight: 48 }} onClick={startDemo}><PlayCircle size={16} /> Lihat demo</button>
          </div>
          <input ref={fileInput} type="file" accept="video/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) start('file', f); }} />
        </div>
      )}

      {stage === 'loading' && (
        <div className="coach-center">
          <Loader size={28} className="spin" />
          <p className="small" style={{ marginTop: 12 }}>Menyiapkan pendeteksi gerakan</p>
        </div>
      )}

      {stage === 'error' && (
        <div className="coach-panel enter-push">
          <h2 className="h-2">Kamera belum bisa dipakai</h2>
          <p className="muted small" style={{ margin: '6px 0 16px' }}>{error}</p>
          <div className="stack">
            <button className="btn btn-primary btn-block" onClick={() => start('camera')}><Camera size={18} /> Coba lagi</button>
            <button className="btn btn-secondary btn-block" onClick={startDemo}><PlayCircle size={18} /> Lihat demo tanpa kamera</button>
            <button className="btn btn-secondary btn-block" onClick={() => fileInput.current?.click()}><Video size={18} /> Pilih video dari galeri</button>
            <button className="btn btn-secondary btn-block" onClick={onClose}>Kembali, hitung manual</button>
          </div>
          <input ref={fileInput} type="file" accept="video/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) start('file', f); }} />
        </div>
      )}

      {stage === 'running' && (
        <>
          {isDemo && (
            <div className="coach-demo">
              <span className="tag lime">DEMO{demoName && demoName !== exercise.name ? ` · ${demoName}` : ''}</span>
              <span key={demoLabel} className="coach-demo-label enter">{demoLabel}</span>
            </div>
          )}
          <div className="coach-hud" style={isDemo ? { top: 'calc(var(--safe-top) + 132px)' } : undefined}>
            <div className={`coach-count ${out?.lastRepGood === false ? 'warn' : ''}`}>
              <span key={out?.reps ?? 0} className="num bump">{out?.reps ?? 0}</span>
              <small className="num">/ {goal}</small>
            </div>
            <div className="coach-gauge" aria-label="Kedalaman gerakan">
              <i style={{ transform: `scaleY(${out?.progress ?? 0})` }} />
              <span>{exercise.reps[0] === exercise.reps[1] ? 'Tahan' : 'Gerak'}</span>
            </div>
          </div>
          <div className="coach-bottom">
            <div className={`coach-cue ${out?.cue?.level ?? 'info'} ${out?.cue ? 'show' : ''}`} aria-live="polite">
              {out?.cue?.text ?? (out?.inPosition ? `Target ${repLabel(exercise)}` : '')}
            </div>
            <div className="row" style={{ gap: 10 }}>
              {onUnwell && <button className="btn coach-unwell" onClick={() => { onClose(); onUnwell(); }} aria-label="Berhenti, saya tidak enak badan"><ShieldAlert size={18} /></button>}
              {isDemo
                ? <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { cancelAnimationFrame(raf.current); setOut(null); setStage('intro'); }}><Camera size={18} /> Coba dengan kamera</button>
                : <button className="btn btn-primary" style={{ flex: 1 }} onClick={finish}><Check size={18} /> {onDone ? `Pakai ${out?.reps ?? 0} ulangan` : 'Selesai'}</button>}
            </div>
            <p className="coach-meta num">{isDemo ? 'Gerakan simulasi, dianalisis oleh mesin yang sama dengan kamera' : out?.visible ? (out.inPosition ? 'Terdeteksi' : 'Masuk ke posisi awal') : 'Mencari badan'} · {fps} fps</p>
          </div>
        </>
      )}
    </div>,
    host,
  );
}

import { Suspense, lazy, useState } from 'react';
import { ChevronLeft, TriangleAlert, ArrowDown, ArrowUp, Package, ScanEye } from 'lucide-react';

const Coach = lazy(() => import('../vision/Coach'));
import { EXERCISES, MUSCLE_LABEL } from '../data/program';
import { BodyMap, bestView } from '../components/BodyMap';
import { Seg, TopBar } from '../components/ui';
import { useNav } from '../nav';
import { useApp } from '../lib/store';
import { programWeek, repLabel, setsFor } from '../lib/program';

type T = 'cara' | 'otot' | 'tips';

export default function Detail({ id }: { id: string }) {
  const { pop } = useNav();
  const week = programWeek(useApp((s) => s.profile.startDate));
  const [tab, setTab] = useState<T>('cara');
  const e = EXERCISES.find((x) => x.id === id) ?? EXERCISES[0];
  const [coach, setCoach] = useState(false);
  const [side, setSide] = useState<'front' | 'back'>(bestView(e.primary) === 'b' ? 'back' : 'front');
  const idx = EXERCISES.indexOf(e) + 1;

  return (
    <div className="stack-lg">
      <TopBar
        left={<button className="icon-btn" onClick={pop} aria-label="Kembali"><ChevronLeft size={22} /></button>}
        right={<span className="tag num">Gerakan {idx} / {EXERCISES.length}</span>}
      />

      <div className="card raised" style={{ padding: '14px 8px 14px' }}>
        <div key={side} className="enter" style={{ display: 'grid', placeItems: 'center' }}>
          <BodyMap primary={e.primary} secondary={e.secondary} view={side} callouts height={340} />
        </div>
        <div className="between" style={{ padding: '10px 8px 0' }}>
          <div className="row xs muted" style={{ gap: 14 }}>
            <span className="row" style={{ gap: 6 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--accent)' }} /> Utama</span>
            <span className="row" style={{ gap: 6 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: '#5d6e26' }} /> Pendukung</span>
          </div>
          <div style={{ width: 168 }}>
            <Seg label="Sisi tubuh" value={side} onChange={setSide} options={[{ value: 'front', label: 'Depan' }, { value: 'back', label: 'Belakang' }]} />
          </div>
        </div>
      </div>

      <div>
        <h1 className="h-display">{e.name}</h1>
        <div className="row" style={{ marginTop: 10, flexWrap: 'wrap', gap: 8 }}>
          <span className="tag lime num">{setsFor(e, week)} set x {repLabel(e)}</span>
          {e.hold && <span className="tag">{e.hold}</span>}
          <span className="tag">{e.level}</span>
          <span className="tag"><Package size={12} /> {e.equipment}</span>
        </div>
      </div>

      <button className="card press row" onClick={() => setCoach(true)}>
        <span className="coach-ico" style={{ width: 40, height: 40 }}><ScanEye size={20} /></span>
        <span style={{ flex: 1 }}>
          <span className="h-3" style={{ display: 'block' }}>Cek bentuk dengan kamera</span>
          <span className="muted small">Hitung ulangan dan koreksi posisi secara langsung</span>
        </span>
      </button>

      <Seg label="Bagian detail" value={tab} onChange={setTab}
        options={[{ value: 'cara', label: 'Cara' }, { value: 'otot', label: 'Otot' }, { value: 'tips', label: 'Tips' }]} />

      <div key={tab} className="enter">
        {tab === 'cara' && (
          <div className="stack-lg">
            <ol className="steps">
              {e.steps.map((s, i) => <li key={i}><span className="step-n num">{i + 1}</span><span style={{ paddingTop: 3 }}>{s}</span></li>)}
            </ol>
            <div className="card">
              <div className="row" style={{ gap: 8, color: 'var(--warning)' }}><TriangleAlert size={16} /><h2 className="h-3" style={{ color: 'var(--text)' }}>Kesalahan umum</h2></div>
              <ul style={{ margin: '10px 0 0', paddingLeft: 18, color: 'var(--text-2)' }} className="stack small">
                {e.mistakes.map((m) => <li key={m}>{m}</li>)}
              </ul>
            </div>
          </div>
        )}
        {tab === 'otot' && (
          <div className="card list">
            {e.primary.map((m) => <div key={m} className="list-item between"><span>{MUSCLE_LABEL[m]}</span><span className="tag lime">Utama</span></div>)}
            {e.secondary.map((m) => <div key={m} className="list-item between"><span className="muted">{MUSCLE_LABEL[m]}</span><span className="tag">Pendukung</span></div>)}
          </div>
        )}
        {tab === 'tips' && (
          <div className="stack">
            <div className="card row" style={{ alignItems: 'flex-start' }}>
              <ArrowDown size={18} color="var(--text-2)" style={{ marginTop: 2, flex: 'none' }} />
              <div><h2 className="h-3">Versi lebih mudah</h2><p className="muted small" style={{ margin: '4px 0 0' }}>{e.easier}</p></div>
            </div>
            <div className="card row" style={{ alignItems: 'flex-start' }}>
              <ArrowUp size={18} color="var(--accent)" style={{ marginTop: 2, flex: 'none' }} />
              <div><h2 className="h-3">Versi lebih berat</h2><p className="muted small" style={{ margin: '4px 0 0' }}>{e.harder}</p></div>
            </div>
            {e.tips.map((t) => <p key={t} className="muted small" style={{ margin: '4px 4px 0' }}>{t}</p>)}
          </div>
        )}
      </div>
      {coach && <Suspense fallback={null}><Coach exercise={e} onClose={() => setCoach(false)} /></Suspense>}
    </div>
  );
}

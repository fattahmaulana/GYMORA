import { useState } from 'react';
import { ChevronRight, Layers, Gauge } from 'lucide-react';
import { EXERCISES, type Category } from '../data/program';
import { BodyMap } from '../components/BodyMap';
import { TopBar } from '../components/ui';
import { useNav } from '../nav';
import { useApp } from '../lib/store';
import { programWeek, repLabel, setsFor } from '../lib/program';

const FILTERS: ('Semua' | Category)[] = ['Semua', 'Bahu', 'Lengan', 'Punggung', 'Dada'];

export default function Library() {
  const [f, setF] = useState<(typeof FILTERS)[number]>('Semua');
  const { push } = useNav();
  const week = programWeek(useApp((s) => s.profile.startDate));
  const list = f === 'Semua' ? EXERCISES : EXERCISES.filter((e) => e.tags.includes(f));

  return (
    <div className="stack-lg">
      <div>
        <TopBar />
        <h1 className="h-display">Gerakan</h1>
        <p className="muted" style={{ marginTop: 6 }}>9 gerakan tanpa alat. Urutan sesuai sesi latihan.</p>
      </div>

      <div className="chips" role="group" aria-label="Filter otot">
        {FILTERS.map((x) => (
          <button key={x} className="chip" aria-pressed={f === x} onClick={() => setF(x)}>{x}</button>
        ))}
      </div>

      <div key={f} className="stack stagger">
        {list.map((e) => (
          <button key={e.id} className="card press ex-card" onClick={() => push({ name: 'detail', id: e.id })}>
            <div className="ex-thumb"><BodyMap primary={e.primary} secondary={e.secondary} view="auto" crop height={88} /></div>
            <div style={{ minWidth: 0 }}>
              <h2 className="h-3">{e.name}</h2>
              <p className="muted small" style={{ margin: '2px 0 0' }}>{e.short}</p>
              <div className="ex-meta">
                <span className="num"><Layers size={13} /> {setsFor(e, week)} x {repLabel(e)}</span>
                <span><Gauge size={13} /> {e.level}</span>
              </div>
            </div>
            <ChevronRight size={18} color="var(--text-3)" />
          </button>
        ))}
      </div>
    </div>
  );
}

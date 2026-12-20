import { useState } from 'react';
import { ChevronLeft, Plus, ShieldAlert, Share2, Trash2, ClipboardList, Phone } from 'lucide-react';
import { useApp, type SymptomLog } from '../lib/store';
import { EXERCISES, SYMPTOMS } from '../data/program';
import { Check, Sheet, TopBar } from '../components/ui';
import { useNav } from '../nav';
import { fmtShort, todayKey } from '../lib/date';
import { share, tap } from '../lib/native';

const isSevere = (l: Pick<SymptomLog, 'severity' | 'symptoms'>) => l.severity >= 4 || l.symptoms.includes('Napas sesak');

export default function Symptoms({ openForm = false, exerciseId }: { openForm?: boolean; exerciseId?: string }) {
  const s = useApp();
  const { pop, toast } = useNav();
  const [form, setForm] = useState(openForm);
  const [picked, setPicked] = useState<string[]>([]);
  const [sev, setSev] = useState(2);
  const [ex, setEx] = useState(exerciseId ?? '');
  const [note, setNote] = useState('');
  const [alert, setAlert] = useState(false);

  const save = () => {
    const log = { date: todayKey(), exerciseId: ex || undefined, symptoms: picked, severity: sev, note: note.trim() };
    s.addSymptom(log);
    tap('success');
    setForm(false);
    if (isSevere(log)) setAlert(true); else toast('Gejala tercatat');
    setPicked([]); setSev(2); setNote('');
  };

  const report = () => {
    const lines = s.symptoms.map((l) => {
      const exName = EXERCISES.find((e) => e.id === l.exerciseId)?.name;
      return `${l.date} | ${l.symptoms.join(', ') || '-'} | tingkat ${l.severity}/5${exName ? ` | saat ${exName}` : ''}${l.note ? ` | ${l.note}` : ''}`;
    });
    return `Catatan gejala setelah olahraga\nTinggi ${s.profile.heightCm} cm, berat awal ${s.profile.startKg} kg\n\n${lines.join('\n')}`;
  };

  return (
    <div className="stack-lg">
      <TopBar
        left={<button className="icon-btn" onClick={pop} aria-label="Kembali"><ChevronLeft size={22} /></button>}
        right={s.symptoms.length > 0 && <button className="icon-btn" aria-label="Bagikan untuk dokter" onClick={async () => { if (await share(report(), 'Catatan gejala')) toast('Siap dibagikan'); }}><Share2 size={19} /></button>}
      />
      <div>
        <h1 className="h-display">Catatan gejala</h1>
        <p className="muted" style={{ marginTop: 6 }}>Tunjukkan catatan ini ke dokter. Pola waktu dan gerakan membantu mencari penyebabnya.</p>
      </div>

      {alert && <Emergency onClose={() => setAlert(false)} />}

      <button className="btn btn-primary btn-block" onClick={() => setForm(true)}><Plus size={18} /> Catat gejala baru</button>

      {s.symptoms.length === 0 ? (
        <div className="card empty"><ClipboardList size={28} /><p style={{ margin: 0 }}>Belum ada catatan. Semoga tetap begitu.</p></div>
      ) : (
        <div className="stack stagger">
          {s.symptoms.map((l) => {
            const exName = EXERCISES.find((e) => e.id === l.exerciseId)?.name;
            return (
              <div key={l.id} className={`card ${isSevere(l) ? 'danger-card' : ''}`}>
                <div className="between">
                  <span className="small muted">{l.date === todayKey() ? 'Hari ini' : fmtShort(l.date)}{exName ? ` · ${exName}` : ''}</span>
                  <button className="icon-btn ghost" style={{ width: 36, height: 36 }} aria-label="Hapus catatan" onClick={() => s.removeSymptom(l.id)}><Trash2 size={16} color="var(--text-3)" /></button>
                </div>
                <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {l.symptoms.map((x) => <span key={x} className="tag">{x}</span>)}
                  <span className="tag num" style={isSevere(l) ? { background: 'var(--danger-dim)', color: 'var(--danger)' } : undefined}>Tingkat {l.severity}/5</span>
                </div>
                {l.note && <p className="muted small" style={{ margin: '10px 0 0' }}>{l.note}</p>}
              </div>
            );
          })}
        </div>
      )}

      <Sheet open={form} onClose={() => setForm(false)} label="Catat gejala">
        <h2 className="h-2">Apa yang Anda rasakan?</h2>
        <p className="muted small" style={{ marginTop: 4 }}>Hentikan latihan dulu. Pilih semua yang sesuai.</p>
        <div className="grid-2" style={{ marginTop: 16, gap: 8 }}>
          {SYMPTOMS.map((x) => {
            const on = picked.includes(x);
            return (
              <button key={x} className="card press row" style={{ padding: 12, gap: 10, borderColor: on ? 'var(--accent)' : undefined }} aria-pressed={on}
                onClick={() => { tap(); setPicked(on ? picked.filter((p) => p !== x) : [...picked, x]); }}>
                <Check on={on} /><span className="small" style={{ fontWeight: 550 }}>{x}</span>
              </button>
            );
          })}
        </div>

        <p className="small muted" style={{ margin: '20px 0 8px', fontWeight: 550 }}>Seberapa berat? <span className="num" style={{ color: 'var(--text)' }}>{sev}/5</span></p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} className="btn btn-sm num" aria-pressed={sev === n} onClick={() => { tap(); setSev(n); }}
              style={{ background: sev === n ? (n >= 4 ? 'var(--danger)' : 'var(--accent)') : 'var(--raised)', color: sev === n ? '#0b0c0e' : 'var(--text-2)', border: '1px solid var(--border)' }}>{n}</button>
          ))}
        </div>
        <div className="between faint xs" style={{ marginTop: 6 }}><span>Ringan</span><span>Sangat berat</span></div>

        <div className="field" style={{ marginTop: 18 }}>
          <label htmlFor="sx-ex">Saat gerakan apa?</label>
          <select id="sx-ex" className="input" value={ex} onChange={(e) => setEx(e.target.value)}>
            <option value="">Tidak saat latihan / tidak tahu</option>
            {EXERCISES.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="sx-note">Catatan (makanan sebelumnya, lokasi, debu, dll.)</label>
          <textarea id="sx-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Contoh: makan kacang 1 jam sebelum latihan" />
        </div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 18 }} disabled={!picked.length} onClick={save}>Simpan catatan</button>
      </Sheet>
    </div>
  );
}

function Emergency({ onClose }: { onClose: () => void }) {
  return (
    <section className="card danger-card enter-push" role="alert">
      <div className="row" style={{ gap: 10 }}><ShieldAlert size={22} color="var(--danger)" /><h2 className="h-2">Hentikan latihan hari ini</h2></div>
      <ul className="stack small" style={{ margin: '12px 0 0', paddingLeft: 18 }}>
        <li>Duduk tegak, bernapas pelan, jauhi debu atau pemicu.</li>
        <li><b>Segera ke IGD</b> jika napas sangat sulit, bibir atau wajah membengkak, atau sulit menelan.</li>
        <li>Jika membaik, tetap periksakan ke dokter atau puskesmas sebelum latihan lagi.</li>
      </ul>
      <div className="row" style={{ marginTop: 14, gap: 8 }}>
        <a className="btn btn-sm" href="tel:112" style={{ background: 'var(--danger)', color: '#0b0c0e', textDecoration: 'none', flex: 1 }}><Phone size={16} /> Panggil 112</a>
        <button className="btn btn-sm btn-secondary" style={{ flex: 1 }} onClick={onClose}>Saya mengerti</button>
      </div>
    </section>
  );
}

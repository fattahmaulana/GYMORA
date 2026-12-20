import { useState } from 'react';
import { Plus, Scale, TrendingUp, Activity, Info } from 'lucide-react';
import { useApp, currentWeight } from '../lib/store';
import { WeightChart } from '../components/WeightChart';
import { Seg, Sheet, TopBar, useCountUp } from '../components/ui';
import { daysBetween, fmtKg, fmtShort, todayKey } from '../lib/date';
import { useNav } from '../nav';
import { tap } from '../lib/native';

export default function Progress() {
  const s = useApp();
  const { toast } = useNav();
  const [sheet, setSheet] = useState<null | 'weight' | 'pushup'>(null);
  const [val, setVal] = useState('');
  const [view, setView] = useState<'berat' | 'pushup'>('berat');

  const kg = currentWeight(s);
  const { heightCm, targetKg, startKg } = s.profile;
  const bmi = kg / Math.pow(heightCm / 100, 2);
  const bmiA = useCountUp(+bmi.toFixed(1), 400, 1);
  const gained = kg - startKg;

  // Weekly rate from the last ~14 days of entries
  const w = s.weights;
  let rate: number | null = null;
  if (w.length >= 2) {
    const last = w[w.length - 1];
    const ref = [...w].reverse().find((x) => daysBetween(x.date, last.date) >= 7) ?? w[0];
    const days = daysBetween(ref.date, last.date);
    if (days >= 6) rate = ((last.kg - ref.kg) / days) * 7;
  }
  const note = rate === null ? null
    : rate > 0.5 ? { c: 'var(--warning)', t: 'Naik lebih dari 0,5 kg per minggu. Sebagian mungkin lemak. Kurangi sedikit porsi minyak atau santan.' }
    : rate < 0.25 ? { c: 'var(--warning)', t: 'Naik kurang dari 0,25 kg per minggu. Tambah sekitar 250 kkal: 1 telur dan 1 porsi nasi.' }
    : { c: 'var(--accent)', t: 'Laju naik sudah pas. Pertahankan.' };

  const submit = () => {
    const n = Number(val.replace(',', '.'));
    if (sheet === 'weight' && n >= 30 && n <= 200) { s.addWeight(+n.toFixed(1)); toast('Berat tersimpan'); }
    else if (sheet === 'pushup' && n >= 0 && n <= 200) { s.addPushup(Math.round(n)); toast('Hasil tes tersimpan'); }
    else return;
    tap('success'); setSheet(null); setVal('');
  };

  const maxPush = Math.max(1, ...s.pushups.map((p) => p.reps));

  return (
    <div className="stack-lg stagger">
      <div>
        <TopBar right={<button className="icon-btn" onClick={() => { setVal(''); setSheet(view === 'berat' ? 'weight' : 'pushup'); }} aria-label="Tambah catatan"><Plus size={20} /></button>} />
        <h1 className="h-display">Progres</h1>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        <Mini icon={<Scale size={15} />} label="Sekarang" v={fmtKg(kg)} unit="kg" />
        <Mini icon={<TrendingUp size={15} />} label="Naik" v={`${gained >= 0 ? '+' : ''}${fmtKg(gained)}`} unit="kg" />
        <Mini icon={<Activity size={15} />} label="BMI" v={bmiA.toFixed(1)} unit="" />
      </div>

      <Seg label="Jenis grafik" value={view} onChange={setView} options={[{ value: 'berat', label: 'Berat badan' }, { value: 'pushup', label: 'Tes push-up' }]} />

      {view === 'berat' && (
        <div key="b" className="stack enter">
          <section className="card" style={{ padding: '16px 10px 10px' }}>
            <div className="between" style={{ padding: '0 6px 8px' }}>
              <h2 className="h-3">Menuju {targetKg} kg</h2>
              <span className="muted small num">sisa {fmtKg(Math.max(0, targetKg - kg))} kg</span>
            </div>
            <WeightChart data={s.weights} target={targetKg} start={startKg} />
          </section>
          {note ? (
            <div className="card row" style={{ alignItems: 'flex-start' }}>
              <Info size={18} color={note.c} style={{ flex: 'none', marginTop: 2 }} />
              <div>
                <p className="num" style={{ margin: 0, fontWeight: 650 }}>{rate! >= 0 ? '+' : ''}{fmtKg(rate!)} kg per minggu</p>
                <p className="muted small" style={{ margin: '2px 0 0' }}>{note.t}</p>
              </div>
            </div>
          ) : (
            <p className="muted small" style={{ margin: '0 4px' }}>Timbang tiap minggu, pagi hari sebelum makan. Laju naik muncul setelah 2 catatan berjarak seminggu.</p>
          )}
          <button className="btn btn-secondary btn-block" onClick={() => { setVal(''); setSheet('weight'); }}><Plus size={18} /> Catat berat hari ini</button>
          {s.weights.length > 0 && (
            <div className="card list" style={{ padding: '4px 16px' }}>
              {[...s.weights].reverse().slice(0, 8).map((x) => (
                <div key={x.date} className="list-item between" style={{ minHeight: 48 }}>
                  <span className="muted small">{x.date === todayKey() ? 'Hari ini' : fmtShort(x.date)}</span>
                  <span className="num" style={{ fontWeight: 650 }}>{fmtKg(x.kg)} kg</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'pushup' && (
        <div key="p" className="stack enter">
          <section className="card">
            <h2 className="h-3">Tes push-up maksimal</h2>
            <p className="muted small" style={{ margin: '4px 0 14px' }}>Lakukan sebanyak mungkin dengan bentuk benar. Ulangi tiap 2 minggu.</p>
            {s.pushups.length ? (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 140 }}>
                {s.pushups.slice(-8).map((p) => (
                  <div key={p.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                    <span className="num xs" style={{ fontWeight: 700 }}>{p.reps}</span>
                    <div style={{ width: '100%', maxWidth: 32, height: `${(p.reps / maxPush) * 80}%`, minHeight: 4, borderRadius: 8, background: 'var(--accent)', transformOrigin: 'bottom', animation: 'rise 420ms var(--ease) both' }} />
                    <span className="faint xs">{fmtShort(p.date)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty"><Activity size={28} /><p style={{ margin: 0 }}>Belum ada tes. Mulai hari ini untuk tahu titik awal Anda.</p></div>
            )}
          </section>
          <div className="card list" style={{ padding: '4px 16px' }}>
            {[['0 sampai 4', 'Push-up lutut, 3 x 6'], ['5 sampai 10', 'Push-up biasa, 3 x 5-6'], ['11 sampai 20', 'Push-up biasa, 3 x 8'], ['Lebih dari 20', 'Kaki di kursi, 3 x 8']].map(([a, b]) => (
              <div key={a} className="list-item between" style={{ minHeight: 48 }}><span className="small num">{a}</span><span className="muted small">{b}</span></div>
            ))}
          </div>
          <button className="btn btn-secondary btn-block" onClick={() => { setVal(''); setSheet('pushup'); }}><Plus size={18} /> Catat hasil tes</button>
        </div>
      )}

      <Sheet open={sheet !== null} onClose={() => setSheet(null)} label={sheet === 'weight' ? 'Catat berat' : 'Catat tes push-up'}>
        <h2 className="h-2">{sheet === 'weight' ? 'Berat hari ini' : 'Push-up maksimal'}</h2>
        <p className="muted small" style={{ marginTop: 4 }}>{sheet === 'weight' ? 'Pagi hari, sebelum makan, pakaian sama.' : 'Jumlah push-up tanpa berhenti dengan bentuk benar.'}</p>
        <div className="input-suffix" style={{ marginTop: 16 }}>
          <input autoFocus className="input num" style={{ height: 64, fontSize: 28, fontWeight: 700 }} inputMode="decimal"
            placeholder={sheet === 'weight' ? fmtKg(kg) : '10'} value={val} aria-label="Nilai"
            onChange={(e) => setVal(e.target.value.replace(/[^\d.,]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && submit()} />
          <span>{sheet === 'weight' ? 'kg' : 'kali'}</span>
        </div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} disabled={!val} onClick={submit}>Simpan</button>
      </Sheet>
    </div>
  );
}

function Mini({ icon, label, v, unit }: { icon: React.ReactNode; label: string; v: string; unit: string }) {
  return (
    <div className="card" style={{ padding: 14 }}>
      <div className="row muted xs" style={{ gap: 6, fontWeight: 600 }}>{icon}{label}</div>
      <div className="stat-v" style={{ fontSize: 22, marginTop: 8 }}>{v}<small>{unit}</small></div>
    </div>
  );
}

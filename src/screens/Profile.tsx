import { useRef, useState } from 'react';
import { ChevronRight, ShieldAlert, Download, Upload, RotateCcw, Bell, Timer, Ruler, Target, CalendarDays } from 'lucide-react';
import { useApp, exportJSON } from '../lib/store';
import { MEALS, SCHEDULE, DAY_SHORT } from '../data/program';
import { Seg, Sheet, TopBar } from '../components/ui';
import { useNav } from '../nav';
import { download, isNative, setMealReminders, tap } from '../lib/native';
import { fmtShort, todayKey } from '../lib/date';
import { programWeek } from '../lib/program';

export default function Profile() {
  const s = useApp();
  const { push, toast } = useNav();
  const [edit, setEdit] = useState<null | 'height' | 'target'>(null);
  const [val, setVal] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const p = s.profile;

  const saveEdit = () => {
    const n = Number(val.replace(',', '.'));
    if (edit === 'height' && n >= 120 && n <= 230) s.updateProfile({ heightCm: Math.round(n) });
    else if (edit === 'target' && n >= 30 && n <= 200) s.updateProfile({ targetKg: +n.toFixed(1) });
    else return;
    setEdit(null); toast('Tersimpan');
  };

  const toggleMeals = async () => {
    const next = !p.remindMeals;
    const ok = await setMealReminders(next, MEALS.map((m) => m.time));
    if (!isNative) { toast('Pengingat aktif di versi aplikasi Android'); return; }
    if (!ok) { toast('Izin notifikasi ditolak'); return; }
    s.updateProfile({ remindMeals: next }); tap();
  };

  const onImport = async (f?: File) => {
    if (!f) return;
    const ok = s.importData(await f.text());
    toast(ok ? 'Data dipulihkan' : 'File tidak valid');
  };

  return (
    <div className="stack-lg stagger">
      <div>
        <TopBar />
        <h1 className="h-display">Profil</h1>
        <p className="muted" style={{ marginTop: 6 }}>Mulai {fmtShort(p.startDate)} · minggu ke-{programWeek(p.startDate)}</p>
      </div>

      <button className="card press danger-card row" onClick={() => push({ name: 'symptoms' })}>
        <ShieldAlert size={22} color="var(--danger)" />
        <div style={{ flex: 1 }}>
          <h2 className="h-3">Catatan gejala</h2>
          <p className="muted small" style={{ margin: '2px 0 0' }}>{s.symptoms.length ? `${s.symptoms.length} catatan, siap dibagikan ke dokter` : 'Belum ada catatan'}</p>
        </div>
        <ChevronRight size={18} color="var(--text-2)" />
      </button>

      <section>
        <div className="section-title" style={{ marginBottom: 10 }}><h2 className="h-3">Data tubuh</h2></div>
        <div className="card list" style={{ padding: '4px 16px' }}>
          <Row icon={<Ruler size={18} />} label="Tinggi" value={`${p.heightCm} cm`} onClick={() => { setVal(String(p.heightCm)); setEdit('height'); }} />
          <Row icon={<Target size={18} />} label="Target berat" value={`${p.targetKg} kg`} onClick={() => { setVal(String(p.targetKg)); setEdit('target'); }} />
        </div>
      </section>

      <section>
        <div className="section-title" style={{ marginBottom: 10 }}><h2 className="h-3">Latihan</h2></div>
        <div className="card stack">
          <div className="row" style={{ gap: 10 }}><Timer size={18} color="var(--text-2)" /><span style={{ flex: 1 }}>Istirahat antar set</span></div>
          <Seg label="Durasi istirahat" value={String(p.restSec) as '60' | '75' | '90'} onChange={(v) => { tap(); s.updateProfile({ restSec: Number(v) }); }}
            options={[{ value: '60', label: '60 dtk' }, { value: '75', label: '75 dtk' }, { value: '90', label: '90 dtk' }]} />
          <div className="row" style={{ gap: 10, marginTop: 6 }}><CalendarDays size={18} color="var(--text-2)" /><span>Jadwal</span></div>
          <div className="week">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <div key={d} className="day" style={SCHEDULE[d] === 'latihan' ? { background: 'var(--accent-dim)', borderColor: 'transparent' } : undefined}>
                <span className="d-name" style={SCHEDULE[d] === 'latihan' ? { color: 'var(--accent)' } : undefined}>{DAY_SHORT[d]}</span>
                <span className="xs" style={{ color: SCHEDULE[d] === 'latihan' ? 'var(--accent)' : 'var(--text-3)', fontWeight: 600 }}>
                  {SCHEDULE[d] === 'latihan' ? 'Latih' : SCHEDULE[d] === 'jalan' ? 'Jalan' : 'Libur'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="section-title" style={{ marginBottom: 10 }}><h2 className="h-3">Pengingat</h2></div>
        <button className="card press between" onClick={toggleMeals} role="switch" aria-checked={p.remindMeals}>
          <span className="row" style={{ gap: 10 }}><Bell size={18} color="var(--text-2)" /><span>Pengingat jam makan</span></span>
          <span style={{ width: 46, height: 28, borderRadius: 28, background: p.remindMeals ? 'var(--accent)' : 'var(--raised-2)', position: 'relative', transition: 'background var(--t-std) var(--ease)' }}>
            <i style={{ position: 'absolute', top: 3, left: 3, width: 22, height: 22, borderRadius: 22, background: p.remindMeals ? '#0b0c0e' : 'var(--text-2)', transform: `translateX(${p.remindMeals ? 18 : 0}px)`, transition: 'transform var(--t-std) var(--ease)' }} />
          </span>
        </button>
      </section>

      <section>
        <div className="section-title" style={{ marginBottom: 10 }}><h2 className="h-3">Data</h2></div>
        <div className="card list" style={{ padding: '4px 16px' }}>
          <Row icon={<Download size={18} />} label="Cadangkan data" value="JSON" onClick={() => { download(`gymora-backup-${todayKey()}.json`, exportJSON()); toast('File cadangan dibuat'); }} />
          <Row icon={<Upload size={18} />} label="Pulihkan dari file" value="" onClick={() => fileRef.current?.click()} />
          <Row icon={<RotateCcw size={18} color="var(--danger)" />} label="Hapus semua data" value="" danger onClick={() => setConfirmReset(true)} />
        </div>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
        <p className="faint xs" style={{ margin: '8px 4px 0' }}>Data hanya tersimpan di perangkat ini. Cadangkan sebelum ganti HP.</p>
      </section>

      <p className="faint xs" style={{ textAlign: 'center' }}>GYMORA 1.0 · Bukan pengganti saran dokter.</p>

      <Sheet open={edit !== null} onClose={() => setEdit(null)} label="Ubah data">
        <h2 className="h-2">{edit === 'height' ? 'Tinggi badan' : 'Target berat'}</h2>
        <div className="input-suffix" style={{ marginTop: 16 }}>
          <input autoFocus className="input num" style={{ height: 64, fontSize: 28, fontWeight: 700 }} inputMode="decimal" value={val} aria-label="Nilai"
            onChange={(e) => setVal(e.target.value.replace(/[^\d.,]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && saveEdit()} />
          <span>{edit === 'height' ? 'cm' : 'kg'}</span>
        </div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={saveEdit}>Simpan</button>
      </Sheet>

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} label="Hapus data">
        <h2 className="h-2">Hapus semua data?</h2>
        <p className="muted" style={{ marginTop: 6 }}>Berat, sesi, menu, dan catatan gejala akan hilang dan tidak bisa dikembalikan, kecuali Anda punya file cadangan.</p>
        <div className="stack" style={{ marginTop: 16 }}>
          <button className="btn btn-secondary btn-block" onClick={() => setConfirmReset(false)}>Batal</button>
          <button className="btn btn-danger btn-block" onClick={() => { s.reset(); setConfirmReset(false); }}>Ya, hapus semua</button>
        </div>
      </Sheet>
    </div>
  );
}

function Row({ icon, label, value, onClick, danger }: { icon: React.ReactNode; label: string; value: string; onClick: () => void; danger?: boolean }) {
  return (
    <button className="list-item" onClick={onClick}>
      <span style={{ color: danger ? 'var(--danger)' : 'var(--text-2)', display: 'grid' }}>{icon}</span>
      <span style={{ flex: 1, color: danger ? 'var(--danger)' : undefined }}>{label}</span>
      <span className="muted small num">{value}</span>
      <ChevronRight size={16} color="var(--text-3)" />
    </button>
  );
}

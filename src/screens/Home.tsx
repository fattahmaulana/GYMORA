import { ArrowRight, Footprints, Moon, Play, ShieldAlert, Timer, Dumbbell, CircleCheck } from 'lucide-react';
import { useApp, currentWeight } from '../lib/store';
import { useNav } from '../nav';
import { TopBar, useCountUp } from '../components/ui';
import { DAY_SHORT, EXERCISES, MEALS, SCHEDULE, KCAL_TARGET } from '../data/program';
import { fmtKg, fmtLong, keyOf, todayKey, weekOf } from '../lib/date';
import { dayType, estMinutes, programWeek, setsFor } from '../lib/program';

export default function Home() {
  const s = useApp();
  const { push, setTab } = useNav();
  const today = new Date();
  const type = dayType(today);
  const week = programWeek(s.profile.startDate);
  const doneToday = s.sessions.some((x) => x.date === todayKey());
  const kg = currentWeight(s);
  const { startKg, targetKg } = s.profile;
  const pct = Math.max(0, Math.min(1, (kg - startKg) / (targetKg - startKg || 1)));
  const kgAnim = useCountUp(kg, 400, 1);
  const eaten = (s.meals[todayKey()] ?? []);
  const kcal = MEALS.filter((m) => eaten.includes(m.id)).reduce((n, m) => n + m.kcal, 0);
  const totalSets = EXERCISES.reduce((n, e) => n + setsFor(e, week), 0);

  const title = type === 'latihan' ? (doneToday ? 'Sesi selesai.' : 'Hari latihan.') : type === 'jalan' ? 'Jalan santai.' : 'Hari istirahat.';

  return (
    <div className="stack-lg stagger">
      <div>
        <TopBar right={<span className="tag lime num">Minggu {Math.min(week, 12)} / 12</span>} />
        <p className="eyebrow">{fmtLong(today)}</p>
        <h1 className="h-display">{title}</h1>
      </div>

      {type === 'latihan' && !doneToday && (
        <section className="card accent-card" aria-label="Sesi hari ini">
          <div className="between">
            <div>
              <p className="xs" style={{ margin: 0, fontWeight: 700, letterSpacing: '0.08em', opacity: 0.7 }}>SESI HARI INI</p>
              <h2 className="h-2" style={{ marginTop: 4 }}>Tubuh atas</h2>
            </div>
            <Dumbbell size={28} strokeWidth={2} />
          </div>
          <div className="row small" style={{ marginTop: 12, gap: 16, fontWeight: 600 }}>
            <span className="row" style={{ gap: 6 }}><Timer size={16} /> ±{estMinutes(week, s.profile.restSec)} menit</span>
            <span className="num">{EXERCISES.length} gerakan</span>
            <span className="num">{totalSets} set</span>
          </div>
          <button className="btn btn-block" style={{ marginTop: 16, background: 'var(--accent-ink)', color: 'var(--accent)' }} onClick={() => push({ name: 'session' })}>
            <Play size={18} fill="currentColor" /> Mulai latihan
          </button>
        </section>
      )}

      {type === 'latihan' && doneToday && (
        <section className="card row">
          <CircleCheck size={28} color="var(--accent)" />
          <div>
            <h2 className="h-3">Kerja bagus hari ini</h2>
            <p className="muted small" style={{ margin: '2px 0 0' }}>Otot tumbuh saat istirahat. Makan cukup dan tidur 7 sampai 9 jam.</p>
          </div>
        </section>
      )}

      {type !== 'latihan' && (
        <section className="card">
          <div className="row">
            {type === 'jalan' ? <Footprints size={26} color="var(--accent)" /> : <Moon size={26} color="var(--accent)" />}
            <div>
              <h2 className="h-3">{type === 'jalan' ? 'Jalan 20 menit' : 'Pemulihan'}</h2>
              <p className="muted small" style={{ margin: '2px 0 0' }}>
                {type === 'jalan' ? 'Santai saja. Berhenti jika muncul sesak atau gatal.' : 'Tidak ada latihan. Fokus makan 5 kali dan tidur cukup.'}
              </p>
            </div>
          </div>
          <button className="btn btn-secondary btn-block" style={{ marginTop: 14 }} onClick={() => setTab('nutrition')}>
            Lihat menu hari ini <ArrowRight size={18} />
          </button>
        </section>
      )}

      <section aria-label="Minggu ini">
        <div className="section-title" style={{ marginBottom: 10 }}><h2 className="h-3">Minggu ini</h2></div>
        <div className="week">
          {weekOf(today).map((d) => {
            const k = keyOf(d);
            const done = s.sessions.some((x) => x.date === k);
            const train = SCHEDULE[d.getDay()] === 'latihan';
            return (
              <div key={k} className={`day ${train ? 'train' : ''} ${done ? 'done' : ''} ${k === todayKey() ? 'today' : ''}`}>
                <span className="d-name">{DAY_SHORT[d.getDay()]}</span>
                <span className="d-num num">{d.getDate()}</span>
                <span className="d-dot" />
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid-2">
        <button className="card press" onClick={() => setTab('progress')}>
          <p className="muted xs" style={{ margin: 0, fontWeight: 600 }}>Berat badan</p>
          <div className="stat-v" style={{ marginTop: 6 }}>{fmtKg(kgAnim)}<small>kg</small></div>
          <div className="bar" style={{ marginTop: 12 }}><i style={{ transform: `scaleX(${pct})` }} /></div>
          <p className="faint xs num" style={{ margin: '8px 0 0' }}>Target {targetKg} kg</p>
        </button>
        <button className="card press" onClick={() => setTab('nutrition')}>
          <p className="muted xs" style={{ margin: 0, fontWeight: 600 }}>Makan hari ini</p>
          <div className="stat-v" style={{ marginTop: 6 }}>{eaten.length}<small>/ {MEALS.length}</small></div>
          <div className="bar" style={{ marginTop: 12 }}><i style={{ transform: `scaleX(${Math.min(1, kcal / KCAL_TARGET)})` }} /></div>
          <p className="faint xs num" style={{ margin: '8px 0 0' }}>{kcal.toLocaleString('id-ID')} / {KCAL_TARGET.toLocaleString('id-ID')} kkal</p>
        </button>
      </div>

      <button className="card press danger-card row" onClick={() => push({ name: 'symptoms', openForm: true })}>
        <ShieldAlert size={24} color="var(--danger)" style={{ flex: 'none' }} />
        <div style={{ flex: 1 }}>
          <h2 className="h-3">Mata bengkak, sesak, atau gatal?</h2>
          <p className="muted small" style={{ margin: '2px 0 0' }}>Berhenti latihan dan catat gejalanya untuk dokter.</p>
        </div>
        <ArrowRight size={18} color="var(--text-2)" />
      </button>
    </div>
  );
}

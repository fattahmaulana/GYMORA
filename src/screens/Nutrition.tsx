import { useState } from 'react';
import { ArrowRight, Wallet } from 'lucide-react';
import { MEALS, SWAPS, KCAL_TARGET, PROTEIN_TARGET } from '../data/program';
import { Check, Ring, TopBar, useCountUp } from '../components/ui';
import { useApp } from '../lib/store';
import { todayKey } from '../lib/date';
import { tap } from '../lib/native';

export default function Nutrition() {
  const s = useApp();
  const eaten = s.meals[todayKey()] ?? [];
  const kcal = MEALS.filter((m) => eaten.includes(m.id)).reduce((n, m) => n + m.kcal, 0);
  const protein = MEALS.filter((m) => eaten.includes(m.id)).reduce((n, m) => n + m.protein, 0);
  const kcalA = useCountUp(kcal);
  const protA = useCountUp(protein);
  const [budget, setBudget] = useState(String(s.budget[todayKey()] ?? ''));

  return (
    <div className="stack-lg stagger">
      <div>
        <TopBar />
        <h1 className="h-display">Nutrisi</h1>
        <p className="muted" style={{ marginTop: 6 }}>Berat naik dari surplus kalori. Centang setelah makan.</p>
      </div>

      <section className="card row" style={{ gap: 20, padding: 20 }} aria-label="Ringkasan hari ini">
        <Ring progress={kcal / KCAL_TARGET} size={112} stroke={10}>
          <span className="num" style={{ fontSize: 22, fontWeight: 750, letterSpacing: '-0.03em' }}>{Math.round((kcal / KCAL_TARGET) * 100)}%</span>
        </Ring>
        <div className="stack" style={{ flex: 1, gap: 14 }}>
          <div>
            <p className="muted xs" style={{ margin: 0, fontWeight: 600 }}>Kalori</p>
            <p className="num" style={{ margin: '2px 0 0', fontWeight: 700, fontSize: 18 }}>{kcalA.toLocaleString('id-ID')} <span className="muted small">/ {KCAL_TARGET.toLocaleString('id-ID')} kkal</span></p>
          </div>
          <div>
            <p className="muted xs" style={{ margin: 0, fontWeight: 600 }}>Protein</p>
            <p className="num" style={{ margin: '2px 0 6px', fontWeight: 700, fontSize: 18 }}>{protA} <span className="muted small">/ {PROTEIN_TARGET} g</span></p>
            <div className="bar" style={{ height: 6 }}><i style={{ transform: `scaleX(${Math.min(1, protein / PROTEIN_TARGET)})` }} /></div>
          </div>
        </div>
      </section>

      <section>
        <div className="section-title" style={{ marginBottom: 10 }}><h2 className="h-3">Menu hari ini</h2><span className="muted small num">{eaten.length} / {MEALS.length}</span></div>
        <div className="card list" style={{ padding: '4px 16px' }}>
          {MEALS.map((m) => {
            const on = eaten.includes(m.id);
            return (
              <button key={m.id} className="list-item" style={{ alignItems: 'flex-start', padding: '16px 0' }} aria-pressed={on} onClick={() => { tap(); s.toggleMeal(m.id); }}>
                <Check on={on} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="between">
                    <span style={{ fontWeight: 650, color: on ? 'var(--text-2)' : 'var(--text)' }}>{m.name}</span>
                    <span className="faint xs num">{m.time}</span>
                  </div>
                  <p className="muted small" style={{ margin: '2px 0 6px' }}>{m.items}</p>
                  <div className="row" style={{ gap: 6 }}>
                    <span className="tag num">{m.kcal} kkal</span>
                    <span className="tag num">{m.protein} g protein</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        <p className="faint xs" style={{ margin: '8px 4px 0' }}>Angka kalori dan protein adalah perkiraan.</p>
      </section>

      <section className="card">
        <div className="row" style={{ gap: 10 }}><Wallet size={18} color="var(--accent)" /><h2 className="h-3">Anggaran makan hari ini</h2></div>
        <div className="input-suffix" style={{ marginTop: 12 }}>
          <input className="input num" inputMode="numeric" placeholder="Contoh 35000" aria-label="Anggaran dalam rupiah"
            value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ''))}
            onBlur={() => budget && s.setBudget(Number(budget))} />
          <span>Rp</span>
        </div>
        {budget && Number(budget) < 30000 && (
          <p className="small" style={{ margin: '10px 0 0', color: 'var(--warning)' }}>Anggaran ketat. Prioritaskan nasi, telur, tempe, tahu, pisang, dan kacang tanah.</p>
        )}
      </section>

      <section>
        <div className="section-title" style={{ marginBottom: 10 }}><h2 className="h-3">Ganti yang lebih murah</h2></div>
        <div className="card list" style={{ padding: '4px 16px' }}>
          {SWAPS.map((w) => (
            <div key={w.from} className="list-item" style={{ alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <div className="row small" style={{ gap: 8, fontWeight: 600 }}>
                  <span className="muted" style={{ textDecoration: 'line-through', textDecorationColor: 'var(--text-3)' }}>{w.from}</span>
                  <ArrowRight size={14} color="var(--text-3)" />
                  <span>{w.to}</span>
                </div>
                <p className="faint xs" style={{ margin: '2px 0 0' }}>{w.note}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

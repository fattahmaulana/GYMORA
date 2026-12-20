import { useState } from 'react';
import { ArrowRight, ChevronLeft, ShieldAlert } from 'lucide-react';
import { useApp } from '../lib/store';
import { BodyMap } from '../components/BodyMap';
import { Check, Logo } from '../components/ui';

export default function Onboarding() {
  const complete = useApp((s) => s.completeOnboarding);
  const [step, setStep] = useState(0);
  const [height, setHeight] = useState('175');
  const [weight, setWeight] = useState('55');
  const [target, setTarget] = useState('65');
  const [ack, setAck] = useState(false);

  const h = Number(height), w = Number(weight.replace(',', '.')), t = Number(target.replace(',', '.'));
  const valid = h >= 120 && h <= 230 && w >= 30 && w <= 200 && t >= 30 && t <= 200;
  const bmi = valid ? w / Math.pow(h / 100, 2) : 0;

  return (
    <main className="screen no-tab" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="topbar">
        {step > 0
          ? <button className="icon-btn ghost" onClick={() => setStep(step - 1)} aria-label="Kembali"><ChevronLeft size={22} /></button>
          : <div className="brand"><Logo /> GYMORA</div>}
        <div className="ob-dots" aria-label={`Langkah ${step + 1} dari 3`}>{[0, 1, 2].map((i) => <i key={i} className={i === step ? 'on' : ''} />)}</div>
      </div>

      <div key={step} className="enter" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {step === 0 && (
          <>
            <div style={{ display: 'grid', placeItems: 'center', padding: '20px 0 8px' }}>
              <BodyMap primary={['delt_side', 'delt_rear', 'triceps', 'biceps', 'lats', 'upper_back']} secondary={['chest', 'delt_front']} height={250} label />
            </div>
            <p className="eyebrow">Program 12 minggu</p>
            <h1 className="h-display">Bahu lebar, lengan besar, punggung kuat.</h1>
            <p className="muted" style={{ marginTop: 12 }}>
              Latihan di rumah tanpa alat, 3 kali seminggu. Dilengkapi menu makan murah untuk menaikkan berat badan.
            </p>
          </>
        )}

        {step === 1 && (
          <>
            <p className="eyebrow">Data awal</p>
            <h1 className="h-display">Mulai dari angka Anda.</h1>
            <div className="stack" style={{ marginTop: 24 }}>
              <Field label="Tinggi badan" suffix="cm" value={height} onChange={setHeight} />
              <Field label="Berat sekarang" suffix="kg" value={weight} onChange={setWeight} />
              <Field label="Target berat" suffix="kg" value={target} onChange={setTarget} />
            </div>
            {valid && (
              <div className="card" style={{ marginTop: 16 }}>
                <div className="between">
                  <span className="muted small">BMI sekarang</span>
                  <span className="num" style={{ fontWeight: 700 }}>{bmi.toFixed(1)} <span className="muted small">{bmi < 18.5 ? 'Kurus' : bmi < 25 ? 'Normal' : 'Di atas normal'}</span></span>
                </div>
                <div className="between" style={{ marginTop: 8 }}>
                  <span className="muted small">Perkiraan waktu</span>
                  <span className="num" style={{ fontWeight: 700 }}>{Math.max(0, Math.ceil(Math.abs(t - w) / 0.5))} sampai {Math.max(0, Math.ceil(Math.abs(t - w) / 0.25))} minggu</span>
                </div>
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <div style={{ width: 56, height: 56, borderRadius: 18, background: 'var(--danger-dim)', display: 'grid', placeItems: 'center', color: 'var(--danger)', marginTop: 12 }}>
              <ShieldAlert size={28} />
            </div>
            <h1 className="h-display" style={{ marginTop: 16 }}>Keamanan dulu.</h1>
            <p className="muted" style={{ marginTop: 12 }}>
              Anda pernah mengalami mata bengkak, napas sesak, dan gatal setelah olahraga. Itu bisa tanda alergi atau asma karena olahraga.
            </p>
            <div className="card stack" style={{ marginTop: 16 }}>
              <p style={{ margin: 0 }}><b>Berhenti langsung</b> <span className="muted">jika gejala muncul. Aplikasi punya tombol khusus untuk itu.</span></p>
              <p style={{ margin: 0 }}><b>Ke IGD</b> <span className="muted">jika napas sangat sulit atau bibir dan wajah membengkak.</span></p>
              <p style={{ margin: 0 }}><b>Catat gejala</b> <span className="muted">di menu Profil, lalu tunjukkan ke dokter.</span></p>
            </div>
            <button className="card press row" style={{ marginTop: 12 }} onClick={() => setAck(!ack)} aria-pressed={ack}>
              <Check on={ack} />
              <span>Saya sudah atau akan konsultasi ke dokter soal alergi saya sebelum latihan.</span>
            </button>
          </>
        )}

        <div style={{ flex: 1, minHeight: 24 }} />
        <button
          className="btn btn-primary btn-block"
          disabled={(step === 1 && !valid) || (step === 2 && !ack)}
          onClick={() => step < 2 ? setStep(step + 1) : complete({ heightCm: h, startKg: w, targetKg: t })}
        >
          {step < 2 ? 'Lanjut' : 'Mulai program'} <ArrowRight size={18} />
        </button>
      </div>
    </main>
  );
}

function Field({ label, suffix, value, onChange }: { label: string; suffix: string; value: string; onChange: (v: string) => void }) {
  const id = label.replace(/\s/g, '-');
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-suffix">
        <input id={id} className="input num" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))} />
        <span>{suffix}</span>
      </div>
    </div>
  );
}

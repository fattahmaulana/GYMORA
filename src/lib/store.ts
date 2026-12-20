import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { todayKey } from './date';

export interface WeightEntry { date: string; kg: number }
export interface PushupTest { date: string; reps: number }
export interface SessionLog {
  date: string;
  startedAt: number;
  durationSec: number;
  stoppedEarly: boolean;
  exercises: { id: string; reps: number[] }[];
}
export interface SymptomLog {
  id: string;
  date: string;
  exerciseId?: string;
  symptoms: string[];
  severity: number;
  note: string;
}
export interface Profile {
  heightCm: number;
  startKg: number;
  targetKg: number;
  startDate: string;
  restSec: number;
  remindMeals: boolean;
}

export interface AppState {
  version: 1;
  onboarded: boolean;
  clearanceAck: boolean;
  profile: Profile;
  weights: WeightEntry[];
  pushups: PushupTest[];
  sessions: SessionLog[];
  meals: Record<string, string[]>;
  budget: Record<string, number>;
  symptoms: SymptomLog[];

  completeOnboarding: (p: Partial<Profile>) => void;
  updateProfile: (p: Partial<Profile>) => void;
  addWeight: (kg: number, date?: string) => void;
  addPushup: (reps: number) => void;
  addSession: (s: SessionLog) => void;
  toggleMeal: (id: string, date?: string) => void;
  setBudget: (n: number, date?: string) => void;
  addSymptom: (s: Omit<SymptomLog, 'id'>) => void;
  removeSymptom: (id: string) => void;
  importData: (json: string) => boolean;
  reset: () => void;
}

const safeStorage: StateStorage = {
  getItem: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  setItem: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage full or blocked */ } },
  removeItem: (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};

const initial = () => ({
  version: 1 as const,
  onboarded: false,
  clearanceAck: false,
  profile: { heightCm: 175, startKg: 55, targetKg: 65, startDate: todayKey(), restSec: 75, remindMeals: false },
  weights: [] as WeightEntry[],
  pushups: [] as PushupTest[],
  sessions: [] as SessionLog[],
  meals: {} as Record<string, string[]>,
  budget: {} as Record<string, number>,
  symptoms: [] as SymptomLog[],
});

const DATA_KEYS = ['version', 'onboarded', 'clearanceAck', 'profile', 'weights', 'pushups', 'sessions', 'meals', 'budget', 'symptoms'] as const;

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      ...initial(),
      completeOnboarding: (p) => set((s) => {
        const profile = { ...s.profile, ...p, startDate: todayKey() };
        return {
          onboarded: true, clearanceAck: true, profile,
          weights: s.weights.length ? s.weights : [{ date: todayKey(), kg: profile.startKg }],
        };
      }),
      updateProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      addWeight: (kg, date = todayKey()) => set((s) => ({
        weights: [...s.weights.filter((w) => w.date !== date), { date, kg }].sort((a, b) => a.date.localeCompare(b.date)),
      })),
      addPushup: (reps) => set((s) => ({
        pushups: [...s.pushups.filter((p) => p.date !== todayKey()), { date: todayKey(), reps }],
      })),
      addSession: (log) => set((s) => ({ sessions: [...s.sessions, log] })),
      toggleMeal: (id, date = todayKey()) => set((s) => {
        const cur = s.meals[date] ?? [];
        const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
        return { meals: { ...s.meals, [date]: next } };
      }),
      setBudget: (n, date = todayKey()) => set((s) => ({ budget: { ...s.budget, [date]: n } })),
      addSymptom: (log) => set((s) => ({
        symptoms: [{ ...log, id: Math.random().toString(36).slice(2, 10) }, ...s.symptoms],
      })),
      removeSymptom: (id) => set((s) => ({ symptoms: s.symptoms.filter((x) => x.id !== id) })),
      importData: (json) => {
        try {
          const data = JSON.parse(json);
          if (!data || data.version !== 1 || !data.profile) return false;
          const picked: Record<string, unknown> = {};
          for (const k of DATA_KEYS) if (k in data) picked[k] = data[k];
          set(picked as Partial<AppState>);
          return true;
        } catch { return false; }
      },
      reset: () => set(initial()),
    }),
    {
      name: 'gymora-data',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]])) as Partial<AppState>,
    },
  ),
);

export const exportJSON = () => {
  const s = useApp.getState();
  return JSON.stringify(Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]])), null, 2);
};

export const currentWeight = (s: AppState) =>
  s.weights.length ? s.weights[s.weights.length - 1].kg : s.profile.startKg;

import { EXERCISES, SCHEDULE, type Exercise } from '../data/program';
import { daysBetween, keyOf, todayKey } from './date';
import type { AppState } from './store';

export const programWeek = (startDate: string) => Math.max(1, Math.floor(daysBetween(startDate, todayKey()) / 7) + 1);

export const setsFor = (ex: Exercise, week: number) => (week <= 2 ? Math.min(2, ex.sets) : ex.sets);

export const repLabel = (ex: Exercise) => {
  const r = ex.reps[0] === ex.reps[1] ? `${ex.reps[0]}` : `${ex.reps[0]}-${ex.reps[1]}`;
  return `${r}${ex.perSide ? ' per sisi' : ''}${ex.repNote ? ` ${ex.repNote}` : ''}`;
};

export const dayType = (d = new Date()) => SCHEDULE[d.getDay()];

export const sessionOn = (s: AppState, d: Date) => s.sessions.find((x) => x.date === keyOf(d));

/** Warm-up + ~35 s of work per set + the chosen rest between sets. */
export const estMinutes = (week: number, restSec: number) => {
  const sets = EXERCISES.reduce((n, e) => n + setsFor(e, week), 0);
  return Math.round(5 + (sets * 35 + (sets - 1) * restSec) / 60);
};

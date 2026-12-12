import { useSyncExternalStore } from 'react';
import type { AppData, Exercise, FoodEntry, Settings, Template, Workout, WorkoutExercise } from './types';
import { LIBRARY } from './exercises';
import { dayKey, uid } from './utils';

const KEY = 'fitlab-v1';

function empty(): AppData {
  return {
    version: 1,
    settings: { name: '', restSeconds: 90, calorieGoal: 2200, stepGoal: 10000, startedAt: null },
    customExercises: [],
    templates: [
      {
        id: uid(), name: 'Haut du corps', type: 'Musculation', createdAt: Date.now(), lastUsed: null,
        exercises: [
          { exerciseId: 'bench', sets: 4, reps: 8, weight: null, minutes: null, km: null },
          { exerciseId: 'row', sets: 4, reps: 10, weight: null, minutes: null, km: null },
          { exerciseId: 'ohp', sets: 3, reps: 10, weight: null, minutes: null, km: null },
          { exerciseId: 'curl', sets: 3, reps: 12, weight: null, minutes: null, km: null },
        ],
      },
      {
        id: uid(), name: 'Jambes', type: 'Musculation', createdAt: Date.now(), lastUsed: null,
        exercises: [
          { exerciseId: 'squat', sets: 4, reps: 8, weight: null, minutes: null, km: null },
          { exerciseId: 'rdl', sets: 3, reps: 10, weight: null, minutes: null, km: null },
          { exerciseId: 'leg-press', sets: 3, reps: 12, weight: null, minutes: null, km: null },
          { exerciseId: 'calf', sets: 3, reps: 15, weight: null, minutes: null, km: null },
        ],
      },
      {
        id: uid(), name: 'Course 5 km', type: 'Cardio', createdAt: Date.now(), lastUsed: null,
        exercises: [{ exerciseId: 'run', sets: 0, reps: null, weight: null, minutes: 30, km: 5 }],
      },
    ],
    workouts: [], foods: [], steps: {},
  };
}

function load(): AppData {
  let d = empty();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const x = JSON.parse(raw) as Partial<AppData>;
      if (x?.version === 1) {
        d = {
          ...empty(), ...x, settings: { ...empty().settings, ...x.settings },
          foods: x.foods ?? [], steps: x.steps ?? {}, workouts: x.workouts ?? [], templates: x.templates ?? empty().templates,
        } as AppData;
      }
    }
  } catch { /* données illisibles */ }
  // Ancienne version : on ne garde que ce qui sert encore
  const clean = d as AppData & Record<string, unknown>;
  delete clean.photos; delete clean.weights; delete clean.measures;
  if (!d.settings.startedAt) {
    const first = d.workouts.length ? Math.min(...d.workouts.map(w => w.start)) : Date.now();
    d.settings.startedAt = Math.min(first, Date.now());
  }
  return d;
}

let data = load();
const listeners = new Set<() => void>();
let onError: ((m: string) => void) | null = null;
export const onStoreError = (fn: (m: string) => void) => { onError = fn; };

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch { onError?.("Impossible d'enregistrer sur cet appareil."); }
}
persist();
// Les photos de la première version ne sont plus utilisées : on les efface de l'appareil.
try { indexedDB.deleteDatabase('fitlab-photos'); } catch { /* indisponible */ }

export const getData = () => data;
export const useData = () => useSyncExternalStore(l => { listeners.add(l); return () => listeners.delete(l); }, getData);

export function update(fn: (d: AppData) => void) {
  const draft = structuredClone(data);
  fn(draft);
  data = draft;
  persist();
  listeners.forEach(l => l());
}

/* ---------- Sélecteurs ---------- */
export const allExercises = (d: AppData = data): Exercise[] => [...LIBRARY, ...d.customExercises];
export const exerciseById = (id: string, d: AppData = data) => allExercises(d).find(e => e.id === id);
export const activeWorkout = (d: AppData = data) => d.workouts.find(w => w.end === null) ?? null;
export const finishedWorkouts = (d: AppData = data) => d.workouts.filter(w => w.end !== null).sort((a, b) => b.start - a.start);

export function workoutVolume(w: Workout) {
  return w.exercises.reduce((s, e) => s + e.sets.reduce((t, x) => t + (x.done && x.reps && x.weight ? x.reps * x.weight : 0), 0), 0);
}
export function workoutCardio(w: Workout) {
  return w.exercises.reduce((s, e) => ({ km: s.km + (e.cardio?.done ? e.cardio.km ?? 0 : 0), minutes: s.minutes + (e.cardio?.done ? e.cardio.minutes ?? 0 : 0) }), { km: 0, minutes: 0 });
}

/** Jours (AAAA-MM-JJ) avec au moins une séance terminée. */
export function trainedDays(d: AppData = data) {
  const m = new Map<string, Workout[]>();
  for (const w of finishedWorkouts(d)) { const k = dayKey(w.start); m.set(k, [...(m.get(k) ?? []), w]); }
  return m;
}

export function lastPerformance(exerciseId: string, excludeWorkoutId?: string, d: AppData = data): WorkoutExercise | null {
  for (const w of finishedWorkouts(d)) {
    if (w.id === excludeWorkoutId) continue;
    const e = w.exercises.find(x => x.exerciseId === exerciseId && (x.sets.some(s => s.done) || x.cardio?.done));
    if (e) return e;
  }
  return null;
}

export function dayFoods(day: string, d: AppData = data) { return d.foods.filter(f => f.day === day); }
export function totals(items: FoodEntry[]) {
  return items.reduce((s, f) => ({ kcal: s.kcal + f.kcal, protein: s.protein + f.protein, carbs: s.carbs + f.carbs, fat: s.fat + f.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
}
/** Objectifs de macros dérivés de l'objectif calorique : 25 % protéines, 50 % glucides, 25 % lipides. */
export function macroGoals(kcal: number) {
  return { protein: Math.round((kcal * 0.25) / 4), carbs: Math.round((kcal * 0.5) / 4), fat: Math.round((kcal * 0.25) / 9) };
}
/** Aliments déjà utilisés, du plus récent au plus ancien (sans doublons). */
export function recentFoods(d: AppData = data) {
  const seen = new Set<string>();
  return [...d.foods].sort((a, b) => b.createdAt - a.createdAt).filter(f => { const k = f.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 12);
}

/* ---------- Actions ---------- */
const newWE = (exerciseId: string, t?: Template['exercises'][number]): WorkoutExercise => {
  const ex = exerciseById(exerciseId);
  const last = lastPerformance(exerciseId);
  if (ex?.kind === 'cardio') {
    return { id: uid(), exerciseId, sets: [], cardio: { minutes: t?.minutes ?? last?.cardio?.minutes ?? null, km: t?.km ?? last?.cardio?.km ?? null, done: false } };
  }
  const n = t?.sets || last?.sets.length || 3;
  const sets = Array.from({ length: n }, (_, i) => {
    const prev = last?.sets[i] ?? last?.sets[last.sets.length - 1];
    return { reps: t?.reps ?? prev?.reps ?? null, weight: t?.weight ?? prev?.weight ?? null, done: false };
  });
  return { id: uid(), exerciseId, sets, cardio: null };
};

export const actions = {
  setSettings(p: Partial<Settings>) { update(d => { d.settings = { ...d.settings, ...p }; }); },

  addCustomExercise(name: string, kind: Exercise['kind'], group: string): Exercise {
    const ex: Exercise = { id: `c-${uid()}`, name, kind, group: kind === 'cardio' ? 'Cardio' : group, custom: true };
    update(d => { d.customExercises.push(ex); });
    return ex;
  },

  saveTemplate(t: Template) {
    update(d => { const i = d.templates.findIndex(x => x.id === t.id); if (i >= 0) d.templates[i] = t; else d.templates.unshift(t); });
  },
  deleteTemplate(id: string) { update(d => { d.templates = d.templates.filter(t => t.id !== id); }); },

  startWorkout(template?: Template): string {
    const id = uid();
    const exercises = template ? template.exercises.map(t => newWE(t.exerciseId, t)) : [];
    update(d => {
      d.workouts.push({ id, name: template?.name ?? 'Séance libre', type: template?.type ?? 'Musculation', templateId: template?.id ?? null, start: Date.now(), end: null, exercises, notes: '', favorite: false });
      if (template) { const t = d.templates.find(x => x.id === template.id); if (t) t.lastUsed = Date.now(); }
    });
    return id;
  },
  updateWorkout(id: string, fn: (w: Workout) => void) { update(d => { const w = d.workouts.find(x => x.id === id); if (w) fn(w); }); },
  addExerciseToWorkout(workoutId: string, exerciseId: string) {
    const we = newWE(exerciseId);
    update(d => {
      const w = d.workouts.find(x => x.id === workoutId);
      if (!w) return;
      w.exercises.push(we);
      const kinds = new Set(w.exercises.map(e => exerciseById(e.exerciseId, d)?.kind));
      w.type = kinds.size > 1 ? 'Mixte' : kinds.has('cardio') ? 'Cardio' : 'Musculation';
    });
  },
  finishWorkout(id: string) {
    update(d => {
      const w = d.workouts.find(x => x.id === id);
      if (!w) return;
      w.end = Date.now();
      w.exercises = w.exercises.map(e => ({ ...e, sets: e.sets.filter(s => s.done) })).filter(e => e.sets.length || e.cardio?.done);
    });
  },
  deleteWorkout(id: string) { update(d => { d.workouts = d.workouts.filter(w => w.id !== id); }); },
  saveWorkoutAsTemplate(w: Workout) {
    actions.saveTemplate({
      id: uid(), name: w.name, type: w.type, createdAt: Date.now(), lastUsed: null,
      exercises: w.exercises.map(e => ({ exerciseId: e.exerciseId, sets: e.sets.length, reps: e.sets[0]?.reps ?? null, weight: e.sets[0]?.weight ?? null, minutes: e.cardio?.minutes ?? null, km: e.cardio?.km ?? null })),
    });
  },

  addFood(f: Omit<FoodEntry, 'id' | 'createdAt'>) { update(d => { d.foods.push({ ...f, id: uid(), createdAt: Date.now() }); }); },
  deleteFood(id: string) { update(d => { d.foods = d.foods.filter(f => f.id !== id); }); },

  setSteps(day: string, steps: number | null) {
    update(d => { if (steps === null || steps <= 0) delete d.steps[day]; else d.steps[day] = Math.round(steps); });
  },

  resetAll() { update(d => { Object.assign(d, empty(), { settings: { ...empty().settings, startedAt: Date.now() } }); }); },
};

export function exportJson() { return JSON.stringify(data, null, 2); }
export function importJson(text: string) {
  const d = JSON.parse(text) as AppData;
  if (d?.version !== 1 || !Array.isArray(d.workouts)) throw new Error('Fichier non reconnu');
  update(x => { Object.assign(x, { ...empty(), ...d, foods: d.foods ?? [], steps: d.steps ?? {}, settings: { ...x.settings, ...d.settings } }); });
}

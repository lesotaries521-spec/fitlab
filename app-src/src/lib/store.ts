import { useSyncExternalStore } from 'react';
import type { AppData, Exercise, MeasureEntry, PhotoMeta, Settings, Template, Workout, WorkoutExercise } from './types';
import { LIBRARY } from './exercises';
import { oneRM, uid } from './utils';
import { clearPhotos, deletePhoto, forgetUrls } from './photos';

const KEY = 'fitlab-v1';

function empty(): AppData {
  return {
    version: 1,
    settings: { name: '', restSeconds: 90, lockEnabled: false, pinHash: null, pinSalt: null, credentialId: null, trackingStart: null },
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
    workouts: [], photos: [], weights: [], measures: [],
  };
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as AppData;
      if (d?.version === 1) return { ...empty(), ...d, settings: { ...empty().settings, ...d.settings } };
    }
  } catch { /* données illisibles */ }
  return empty();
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
export const doneSets = (w: Workout) => w.exercises.reduce((s, e) => s + e.sets.filter(x => x.done).length + (e.cardio?.done ? 1 : 0), 0);

/** Dernières valeurs réalisées pour un exercice (pour pré-remplir). */
export function lastPerformance(exerciseId: string, excludeWorkoutId?: string, d: AppData = data): WorkoutExercise | null {
  for (const w of finishedWorkouts(d)) {
    if (w.id === excludeWorkoutId) continue;
    const e = w.exercises.find(x => x.exerciseId === exerciseId && (x.sets.some(s => s.done) || x.cardio?.done));
    if (e) return e;
  }
  return null;
}

export interface ExercisePoint { date: number; workoutId: string; best1RM: number; maxWeight: number; volume: number; bestSet: string; km: number; minutes: number }
export function exerciseHistory(exerciseId: string, d: AppData = data): ExercisePoint[] {
  return finishedWorkouts(d).flatMap(w => {
    const e = w.exercises.find(x => x.exerciseId === exerciseId);
    if (!e) return [];
    const sets = e.sets.filter(s => s.done && s.reps && s.weight);
    if (e.cardio?.done) return [{ date: w.start, workoutId: w.id, best1RM: 0, maxWeight: 0, volume: 0, bestSet: '', km: e.cardio.km ?? 0, minutes: e.cardio.minutes ?? 0 }];
    if (!sets.length) return [];
    const best = sets.reduce((a, b) => (oneRM(b.weight!, b.reps!) > oneRM(a.weight!, a.reps!) ? b : a));
    return [{
      date: w.start, workoutId: w.id,
      best1RM: oneRM(best.weight!, best.reps!),
      maxWeight: Math.max(...sets.map(s => s.weight!)),
      volume: sets.reduce((t, s) => t + s.reps! * s.weight!, 0),
      bestSet: `${best.weight} kg × ${best.reps}`, km: 0, minutes: 0,
    }];
  }).reverse();
}

/** Records établis pendant une séance. */
export function workoutRecords(w: Workout, d: AppData = data): string[] {
  const out: string[] = [];
  for (const e of w.exercises) {
    const sets = e.sets.filter(s => s.done && s.reps && s.weight);
    if (!sets.length) continue;
    const best = Math.max(...sets.map(s => oneRM(s.weight!, s.reps!)));
    const previous = finishedWorkouts(d).filter(x => x.id !== w.id && x.start < w.start)
      .flatMap(x => x.exercises.filter(y => y.exerciseId === e.exerciseId).flatMap(y => y.sets.filter(s => s.done && s.reps && s.weight).map(s => oneRM(s.weight!, s.reps!))));
    if (previous.length && best > Math.max(...previous) + 0.01) out.push(e.exerciseId);
  }
  return out;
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
    update(d => {
      const i = d.templates.findIndex(x => x.id === t.id);
      if (i >= 0) d.templates[i] = t; else d.templates.unshift(t);
    });
  },
  deleteTemplate(id: string) { update(d => { d.templates = d.templates.filter(t => t.id !== id); }); },

  startWorkout(template?: Template): string {
    const id = uid();
    const exercises = template ? template.exercises.map(t => newWE(t.exerciseId, t)) : [];
    update(d => {
      d.workouts.push({
        id, name: template?.name ?? 'Séance libre', type: template?.type ?? 'Musculation', templateId: template?.id ?? null,
        start: Date.now(), end: null, exercises, notes: '', favorite: false,
      });
      if (template) { const t = d.templates.find(x => x.id === template.id); if (t) t.lastUsed = Date.now(); }
    });
    return id;
  },
  updateWorkout(id: string, fn: (w: Workout) => void) {
    update(d => { const w = d.workouts.find(x => x.id === id); if (w) fn(w); });
  },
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
      // retire les séries non faites
      w.exercises = w.exercises
        .map(e => ({ ...e, sets: e.sets.filter(s => s.done) }))
        .filter(e => e.sets.length || e.cardio?.done);
    });
  },
  deleteWorkout(id: string) {
    update(d => {
      d.workouts = d.workouts.filter(w => w.id !== id);
      d.photos.forEach(p => { if (p.workoutId === id) p.workoutId = null; });
    });
  },
  saveWorkoutAsTemplate(w: Workout) {
    actions.saveTemplate({
      id: uid(), name: w.name, type: w.type, createdAt: Date.now(), lastUsed: null,
      exercises: w.exercises.map(e => ({
        exerciseId: e.exerciseId, sets: e.sets.length, reps: e.sets[0]?.reps ?? null, weight: e.sets[0]?.weight ?? null,
        minutes: e.cardio?.minutes ?? null, km: e.cardio?.km ?? null,
      })),
    });
  },

  addPhotoMeta(p: PhotoMeta) {
    update(d => {
      d.photos.push(p);
      if (p.kind === 'body' && (!d.settings.trackingStart || p.takenAt < d.settings.trackingStart)) d.settings.trackingStart = p.takenAt;
    });
  },
  updatePhoto(id: string, p: Partial<PhotoMeta>) { update(d => { const x = d.photos.find(y => y.id === id); if (x) Object.assign(x, p); }); },
  async deletePhoto(id: string) {
    await deletePhoto(id);
    forgetUrls(id);
    update(d => {
      d.photos = d.photos.filter(p => p.id !== id);
      const body = d.photos.filter(p => p.kind === 'body');
      d.settings.trackingStart = body.length ? Math.min(...body.map(p => p.takenAt)) : null;
    });
  },

  addWeight(kg: number, date = Date.now()) { update(d => { d.weights.push({ id: uid(), date, kg }); d.weights.sort((a, b) => a.date - b.date); }); },
  deleteWeight(id: string) { update(d => { d.weights = d.weights.filter(w => w.id !== id); }); },
  addMeasure(m: Omit<MeasureEntry, 'id'>) { update(d => { d.measures.push({ ...m, id: uid() }); d.measures.sort((a, b) => a.date - b.date); }); },
  deleteMeasure(id: string) { update(d => { d.measures = d.measures.filter(w => w.id !== id); }); },

  async resetAll() {
    await clearPhotos();
    update(d => { Object.assign(d, empty()); });
  },
};

export function exportJson() {
  return JSON.stringify(data, null, 2);
}
export function importJson(text: string) {
  const d = JSON.parse(text) as AppData;
  if (d?.version !== 1 || !Array.isArray(d.workouts)) throw new Error('Fichier non reconnu');
  update(x => { Object.assign(x, { ...empty(), ...d, settings: { ...x.settings, ...d.settings, lockEnabled: x.settings.lockEnabled, pinHash: x.settings.pinHash, pinSalt: x.settings.pinSalt, credentialId: x.settings.credentialId } }); });
}

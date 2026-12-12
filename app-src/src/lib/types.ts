export type ExerciseKind = 'strength' | 'cardio';
export type WorkoutType = 'Musculation' | 'Cardio' | 'Mixte';

export interface Exercise {
  id: string;
  name: string;
  kind: ExerciseKind;
  group: string; // groupe musculaire ou « Cardio »
  custom?: boolean;
}

export interface SetEntry {
  reps: number | null;
  weight: number | null; // kg
  done: boolean;
}

export interface CardioEntry {
  minutes: number | null;
  km: number | null;
  done: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  sets: SetEntry[]; // musculation
  cardio: CardioEntry | null; // cardio
  note?: string;
}

export interface Template {
  id: string;
  name: string;
  type: WorkoutType;
  exercises: { exerciseId: string; sets: number; reps: number | null; weight: number | null; minutes: number | null; km: number | null }[];
  createdAt: number;
  lastUsed: number | null;
}

export interface Workout {
  id: string;
  name: string;
  type: WorkoutType;
  templateId: string | null;
  start: number;
  end: number | null; // null = en cours
  exercises: WorkoutExercise[];
  notes: string;
  favorite: boolean;
}

export type PhotoKind = 'session' | 'body';
export type Angle = 'face' | 'gauche' | 'droit' | 'dos' | 'pose';

export interface PhotoMeta {
  id: string;
  kind: PhotoKind;
  takenAt: number;
  workoutId: string | null;
  angle: Angle | null;
  caption: string;
  favorite: boolean;
  width: number;
  height: number;
}

export interface WeightEntry { id: string; date: number; kg: number }
export interface MeasureEntry { id: string; date: number; chest: number | null; waist: number | null; hips: number | null; arm: number | null; thigh: number | null }

export interface Settings {
  name: string;
  restSeconds: number;
  lockEnabled: boolean;
  pinHash: string | null;
  pinSalt: string | null;
  credentialId: string | null; // Face ID / Touch ID (WebAuthn)
  trackingStart: number | null; // début du suivi photo
}

export interface AppData {
  version: 1;
  settings: Settings;
  customExercises: Exercise[];
  templates: Template[];
  workouts: Workout[];
  photos: PhotoMeta[];
  weights: WeightEntry[];
  measures: MeasureEntry[];
}

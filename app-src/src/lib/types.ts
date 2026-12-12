export type ExerciseKind = 'strength' | 'cardio';
export type WorkoutType = 'Musculation' | 'Cardio' | 'Mixte';

export interface Exercise {
  id: string;
  name: string;
  kind: ExerciseKind;
  group: string; // groupe musculaire ou « Cardio »
  custom?: boolean;
}

export interface SetEntry { reps: number | null; weight: number | null; done: boolean }
export interface CardioEntry { minutes: number | null; km: number | null; done: boolean }

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  sets: SetEntry[];
  cardio: CardioEntry | null;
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

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface FoodEntry {
  id: string;
  day: string; // AAAA-MM-JJ
  meal: Meal;
  name: string;
  qty: string; // ex. « 150 g », « 1 œuf »
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  nutriscore: NutriGrade | null;
  createdAt: number;
}

export type NutriGrade = 'a' | 'b' | 'c' | 'd' | 'e';

export interface Settings {
  name: string;
  restSeconds: number;
  calorieGoal: number;
  stepGoal: number;
  startedAt: number | null; // début du suivi « Lock in »
}

export interface AppData {
  version: 1;
  settings: Settings;
  customExercises: Exercise[];
  templates: Template[];
  workouts: Workout[];
  foods: FoodEntry[];
  steps: Record<string, number>; // AAAA-MM-JJ → pas
}

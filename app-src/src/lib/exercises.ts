import type { Exercise } from './types';

const s = (id: string, name: string, group: string): Exercise => ({ id, name, kind: 'strength', group });
const c = (id: string, name: string): Exercise => ({ id, name, kind: 'cardio', group: 'Cardio' });

/** Bibliothèque d'exercices de base. */
export const LIBRARY: Exercise[] = [
  s('bench', 'Développé couché', 'Pectoraux'),
  s('incline-db', 'Développé incliné haltères', 'Pectoraux'),
  s('dips', 'Dips', 'Pectoraux'),
  s('fly', 'Écarté à la poulie', 'Pectoraux'),
  s('pushup', 'Pompes', 'Pectoraux'),
  s('pullup', 'Tractions', 'Dos'),
  s('lat-pulldown', 'Tirage vertical', 'Dos'),
  s('row', 'Rowing barre', 'Dos'),
  s('seated-row', 'Tirage horizontal', 'Dos'),
  s('deadlift', 'Soulevé de terre', 'Dos'),
  s('ohp', 'Développé militaire', 'Épaules'),
  s('lateral', 'Élévations latérales', 'Épaules'),
  s('face-pull', 'Face pull', 'Épaules'),
  s('curl', 'Curl barre', 'Bras'),
  s('hammer', 'Curl marteau', 'Bras'),
  s('triceps-push', 'Extension triceps poulie', 'Bras'),
  s('skull', 'Barre au front', 'Bras'),
  s('squat', 'Squat', 'Jambes'),
  s('leg-press', 'Presse à cuisses', 'Jambes'),
  s('rdl', 'Soulevé de terre roumain', 'Jambes'),
  s('lunge', 'Fentes', 'Jambes'),
  s('leg-ext', 'Leg extension', 'Jambes'),
  s('leg-curl', 'Leg curl', 'Jambes'),
  s('hip-thrust', 'Hip thrust', 'Jambes'),
  s('calf', 'Mollets debout', 'Jambes'),
  s('plank', 'Gainage', 'Abdos'),
  s('crunch', 'Crunch', 'Abdos'),
  s('hanging-raise', 'Relevés de jambes suspendu', 'Abdos'),
  c('run', 'Course à pied'),
  c('treadmill', 'Tapis de course'),
  c('bike', 'Vélo'),
  c('rower', 'Rameur'),
  c('elliptical', 'Elliptique'),
  c('stairs', 'Stepper'),
  c('walk', 'Marche rapide'),
  c('jump-rope', 'Corde à sauter'),
];

export const GROUPS = ['Pectoraux', 'Dos', 'Épaules', 'Bras', 'Jambes', 'Abdos', 'Cardio'];

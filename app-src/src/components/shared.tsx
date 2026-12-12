import { useEffect, useState, type ReactNode } from 'react';
import { Search, Plus, Check } from 'lucide-react';
import { actions, allExercises, useData } from '../lib/store';
import { GROUPS } from '../lib/exercises';
import { NUTRI_COLORS } from '../lib/foods';
import type { Exercise, NutriGrade } from '../lib/types';
import { haptic } from '../lib/utils';
import { Button, Chip, Sheet, cx, inputCls } from './ui';

/* ---------- Choix d'un exercice ---------- */
export function ExercisePicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (e: Exercise) => void }) {
  const d = useData();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [newGroup, setNewGroup] = useState('Pectoraux');
  useEffect(() => { if (open) { setQ(''); setGroup(''); setCreating(false); setName(''); } }, [open]);
  const list = allExercises(d).filter(e => (!group || e.group === group) && (!q || e.name.toLowerCase().includes(q.toLowerCase())));
  const pick = (e: Exercise) => { haptic(); onPick(e); onClose(); };

  return (
    <Sheet open={open} onClose={onClose} title={creating ? 'Nouvel exercice' : 'Ajouter un exercice'} full
      action={creating ? () => { if (name.trim()) pick(actions.addCustomExercise(name.trim(), newGroup === 'Cardio' ? 'cardio' : 'strength', newGroup)); } : undefined}
      actionLabel="Créer" actionDisabled={!name.trim()}>
      {creating ? (
        <div className="space-y-4">
          <input className={inputCls} placeholder="Nom de l'exercice" value={name} onChange={e => setName(e.target.value)} autoFocus />
          <div className="flex flex-wrap gap-2">{GROUPS.map(g => <Chip key={g} active={newGroup === g} onClick={() => setNewGroup(g)}>{g}</Chip>)}</div>
        </div>
      ) : (
        <>
          <div className="relative mb-3">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-label-2" />
            <input className={cx(inputCls, '!py-2 !pl-9')} placeholder="Rechercher" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
            <Chip active={!group} onClick={() => setGroup('')}>Tous</Chip>
            {GROUPS.map(g => <Chip key={g} active={group === g} onClick={() => setGroup(g)}>{g}</Chip>)}
          </div>
          <div className="list overflow-hidden rounded-[14px] bg-surface">
            {list.map(e => (
              <button key={e.id} onClick={() => pick(e)} className="flex w-full items-center pl-4 text-left active:bg-fill">
                <span className="row-inner flex min-h-[50px] flex-1 items-center justify-between py-2 pr-4">
                  <span><span className="block t-body">{e.name}</span><span className="block t-foot text-label-2">{e.group}</span></span>
                  <Plus size={20} className="text-accent" />
                </span>
              </button>
            ))}
          </div>
          {!list.length && <p className="py-6 text-center t-sub text-label-2">Aucun exercice trouvé.</p>}
          <Button variant="tinted" size="md" className="mt-4 w-full" onClick={() => { setCreating(true); setName(q); }}><Plus size={18} /> Créer un exercice</Button>
        </>
      )}
    </Sheet>
  );
}

/* ---------- Saisie numérique compacte ---------- */
export function NumField({ value, onChange, placeholder, className, autoFocus }: { value: number | null; onChange: (v: number | null) => void; placeholder?: string; className?: string; autoFocus?: boolean }) {
  const [txt, setTxt] = useState(value === null ? '' : String(value).replace('.', ','));
  useEffect(() => { setTxt(value === null ? '' : String(value).replace('.', ',')); }, [value]);
  return (
    <input inputMode="decimal" value={txt} placeholder={placeholder} autoFocus={autoFocus}
      onChange={e => { const v = e.target.value.replace(/[^0-9.,]/g, ''); setTxt(v); const n = parseFloat(v.replace(',', '.')); onChange(Number.isFinite(n) ? n : null); }}
      onFocus={e => e.target.select()}
      className={cx('h-9 w-full rounded-[9px] bg-fill text-center t-body tabular outline-none placeholder:text-label-3 focus:ring-2 focus:ring-accent/40', className)} />
  );
}

export function CheckButton({ done, onClick }: { done: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={done ? 'Marquer non faite' : 'Valider la série'}
      className={cx('press grid h-9 w-9 shrink-0 place-items-center rounded-[9px] transition-colors', done ? 'bg-green text-white anim-pop' : 'bg-fill text-label-3')}>
      <Check size={19} strokeWidth={3} />
    </button>
  );
}

/* ---------- Nutri-Score ---------- */
export function NutriBadge({ grade, size = 'sm', label }: { grade: NutriGrade | null | undefined; size?: 'sm' | 'lg'; label?: boolean }) {
  if (!grade) return size === 'lg' ? <span className="t-foot text-label-3">—</span> : null;
  const big = size === 'lg';
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full font-bold uppercase text-white', big ? 'h-8 pl-1 pr-3 t-sub' : 'h-5 px-1.5 text-[11px]')}
      style={{ background: NUTRI_COLORS[grade], color: grade === 'c' ? '#3a2e00' : '#fff' }}
      title={`Nutri-Score ${grade.toUpperCase()}`}>
      {big && <span className="grid h-6 w-6 place-items-center rounded-full bg-white/25 text-[14px]">{grade.toUpperCase()}</span>}
      {big ? (label === false ? '' : 'Nutri-Score') : grade.toUpperCase()}
    </span>
  );
}

/* ---------- Jauge en arc ---------- */
export function ArcGauge({ value, max, children, color = 'var(--accent)', track = 'rgba(255,255,255,.14)' }: { value: number; max: number; children?: ReactNode; color?: string; track?: string }) {
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  const R = 88, C = Math.PI * R * 1.5; // arc de 270°
  return (
    <div className="relative mx-auto aspect-[1.25] w-full max-w-[240px]">
      <svg viewBox="0 0 220 176" className="h-full w-full">
        <g transform="rotate(135 110 110)">
          <circle cx="110" cy="110" r={R} fill="none" stroke={track} strokeWidth="14" strokeLinecap="round" strokeDasharray={`${C} 999`} />
          <circle cx="110" cy="110" r={R} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
            strokeDasharray={`${Math.max(0.001, C * pct)} 999`} style={{ transition: 'stroke-dasharray .8s cubic-bezier(.2,.8,.2,1)' }} />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pb-4">{children}</div>
    </div>
  );
}

/* ---------- Anneau ---------- */
export function Ring({ value, max, size = 64, stroke = 7, color = 'var(--accent)', track = 'var(--fill)', children }: { value: number; max: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`} style={{ transition: 'stroke-dasharray .8s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

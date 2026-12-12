import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, Minus, Timer, X, Footprints, Ellipsis, Trash2 } from 'lucide-react';
import { actions, activeWorkout, exerciseById, lastPerformance, useData } from '../lib/store';
import { go } from '../lib/router';
import type { WorkoutExercise } from '../lib/types';
import { fmtClock, haptic, pace } from '../lib/utils';
import { Button, Card, Empty, confirm, cx, toast } from '../components/ui';
import { CheckButton, ExercisePicker, NumField } from '../components/shared';

export function WorkoutPage() {
  const d = useData();
  const w = activeWorkout(d);
  const [now, setNow] = useState(Date.now());
  const [picking, setPicking] = useState(false);
  const [rest, setRest] = useState<{ end: number; total: number } | null>(null);
  const [editingName, setEditingName] = useState(false);
  const rang = useRef(false);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!rest) return;
    if (now >= rest.end && !rang.current) { rang.current = true; haptic(250); toast('Repos terminé'); setRest(null); }
  }, [now, rest]);

  if (!w) {
    return (
      <div className="mx-auto max-w-2xl px-5 pt-[calc(env(safe-area-inset-top)+60px)]">
        <Empty icon={<Timer size={32} />} title="Aucune séance en cours" action={<Button size="md" onClick={() => go('/train')}>Choisir une séance</Button>} />
      </div>
    );
  }

  const upd = (fn: (x: WorkoutExercise[]) => void) => actions.updateWorkout(w.id, ww => fn(ww.exercises));
  const total = w.exercises.reduce((s, e) => s + e.sets.length + (e.cardio ? 1 : 0), 0);
  const done = w.exercises.reduce((s, e) => s + e.sets.filter(x => x.done).length + (e.cardio?.done ? 1 : 0), 0);

  function toggleSet(ei: number, si: number) {
    const was = w!.exercises[ei].sets[si].done;
    upd(x => { x[ei].sets[si].done = !was; });
    if (!was) {
      haptic(10);
      rang.current = false;
      const secs = d.settings.restSeconds;
      if (secs > 0) setRest({ end: Date.now() + secs * 1000, total: secs });
    }
  }

  async function finish() {
    if (done === 0) {
      if (await confirm({ title: 'Aucune série validée', message: 'Abandonner cette séance ?', confirmLabel: 'Abandonner la séance', destructive: true })) { actions.deleteWorkout(w!.id); go('/'); }
      return;
    }
    if (done < total && !(await confirm({ title: `${total - done} série${total - done > 1 ? 's' : ''} non validée${total - done > 1 ? 's' : ''}`, message: 'Elles ne seront pas enregistrées.', confirmLabel: 'Terminer quand même' }))) return;
    actions.finishWorkout(w!.id);
    haptic(20);
    go(`/journal/${w!.id}?done=1`);
  }

  async function discard() {
    if (await confirm({ title: 'Abandonner la séance ?', message: 'Rien ne sera enregistré.', confirmLabel: 'Abandonner', destructive: true })) { actions.deleteWorkout(w!.id); go('/'); }
  }

  const restLeft = rest ? Math.max(0, (rest.end - now) / 1000) : 0;

  return (
    <div className="mx-auto min-h-full max-w-2xl px-4 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+130px)]">
      {/* Barre du haut */}
      <div className="sticky top-0 z-30 -mx-4 bg-bg/90 px-4 pt-2 pb-3 backdrop-blur-xl">
        <div className="flex h-11 items-center justify-between">
          <button onClick={() => go('/')} aria-label="Réduire" className="press grid h-9 w-9 place-items-center rounded-full bg-fill"><ChevronDown size={20} /></button>
          <span className="t-headline tabular">{fmtClock((now - w.start) / 1000)}</span>
          <Button size="sm" onClick={finish}>Terminer</Button>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-fill">
          <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
        </div>
      </div>

      <div className="mb-5 mt-2 anim-in">
        {editingName ? (
          <input autoFocus defaultValue={w.name} onBlur={e => { const v = e.target.value.trim(); if (v) actions.updateWorkout(w.id, x => { x.name = v; }); setEditingName(false); }}
            onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className="w-full bg-transparent t-large outline-none" />
        ) : (
          <button onClick={() => setEditingName(true)} className="text-left t-large">{w.name}</button>
        )}
        <p className="t-sub text-label-2">{done}/{total} série{total > 1 ? 's' : ''} · {w.type}</p>
      </div>

      <div className="space-y-4">
        {w.exercises.map((e, ei) => {
          const ex = exerciseById(e.exerciseId, d);
          const prev = lastPerformance(e.exerciseId, w.id, d);
          return (
            <Card key={e.id} className="p-4 anim-in">
              <div className="mb-3 flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="t-headline text-accent">{ex?.name ?? 'Exercice'}</p>
                  <p className="t-foot text-label-2">{ex?.group}</p>
                </div>
                <ExerciseMenu onRemove={() => upd(x => { x.splice(ei, 1); })} />
              </div>

              {e.cardio ? (
                <>
                  <div className="grid grid-cols-[1fr_1fr_40px] items-end gap-2.5">
                    <label className="t-cap font-semibold uppercase text-label-2">Durée (min)<NumField value={e.cardio.minutes} onChange={v => upd(x => { x[ei].cardio!.minutes = v; })} placeholder={String(prev?.cardio?.minutes ?? '30')} className="mt-1" /></label>
                    <label className="t-cap font-semibold uppercase text-label-2">Distance (km)<NumField value={e.cardio.km} onChange={v => upd(x => { x[ei].cardio!.km = v; })} placeholder={String(prev?.cardio?.km ?? '5')} className="mt-1" /></label>
                    <CheckButton done={e.cardio.done} onClick={() => { haptic(10); upd(x => { x[ei].cardio!.done = !x[ei].cardio!.done; }); }} />
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 t-foot text-label-2">
                    <Footprints size={14} />
                    {pace(e.cardio.minutes, e.cardio.km) ? `Allure ${pace(e.cardio.minutes, e.cardio.km)}` : 'Allure calculée automatiquement'}
                    {prev?.cardio && <span className="ml-auto">Dernière : {prev.cardio.km ?? '–'} km · {prev.cardio.minutes ?? '–'} min</span>}
                  </p>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-[28px_1fr_1fr_1fr_36px] items-center gap-2 pb-1.5 t-cap font-semibold uppercase text-label-2">
                    <span>Sér.</span><span>Préc.</span><span className="text-center">kg</span><span className="text-center">Reps</span><span />
                  </div>
                  {e.sets.map((s, si) => {
                    const p = prev?.sets[si];
                    return (
                      <div key={si} className={cx('grid grid-cols-[28px_1fr_1fr_1fr_36px] items-center gap-2 rounded-[10px] py-1 transition-colors', s.done && 'bg-green-soft')}>
                        <span className="pl-1.5 t-sub font-semibold tabular text-label-2">{si + 1}</span>
                        <button className="truncate text-left t-foot tabular text-label-2" disabled={!p}
                          onClick={() => p && upd(x => { x[ei].sets[si].weight = p.weight; x[ei].sets[si].reps = p.reps; })}>
                          {p ? `${p.weight ?? '–'} × ${p.reps ?? '–'}` : '—'}
                        </button>
                        <NumField value={s.weight} onChange={v => upd(x => { x[ei].sets[si].weight = v; })} placeholder="0" />
                        <NumField value={s.reps} onChange={v => upd(x => { x[ei].sets[si].reps = v; })} placeholder="0" />
                        <CheckButton done={s.done} onClick={() => toggleSet(ei, si)} />
                      </div>
                    );
                  })}
                  <div className="mt-2 flex gap-2">
                    <Button variant="gray" size="sm" className="flex-1" onClick={() => upd(x => { const l = x[ei].sets[x[ei].sets.length - 1]; x[ei].sets.push({ reps: l?.reps ?? null, weight: l?.weight ?? null, done: false }); })}><Plus size={15} /> Série</Button>
                    {e.sets.length > 1 && <Button variant="gray" size="sm" onClick={() => upd(x => { x[ei].sets.pop(); })} aria-label="Retirer une série"><Minus size={15} /></Button>}
                  </div>
                </>
              )}
            </Card>
          );
        })}
      </div>

      <Button variant="tinted" className="mt-4 w-full" onClick={() => setPicking(true)}><Plus size={18} /> Ajouter un exercice</Button>

      <textarea defaultValue={w.notes} onBlur={e => actions.updateWorkout(w.id, x => { x.notes = e.target.value; })}
        placeholder="Notes de séance (ressenti, énergie…)" className="mt-4 min-h-20 w-full resize-none rounded-[14px] bg-surface p-4 t-body outline-none placeholder:text-label-3" />

      <Button variant="destructive" size="md" className="mt-6 w-full" onClick={discard}>Abandonner la séance</Button>

      {/* Minuteur de repos */}
      {rest && (
        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+16px)] z-40 mx-auto flex max-w-md items-center gap-3 px-4 anim-in">
          <div className="flex flex-1 items-center gap-3 rounded-full bg-surface py-2 pr-2 pl-4 shadow-[0_10px_40px_rgba(0,0,0,.18)]">
            <Timer size={18} className="text-accent" />
            <div className="flex-1">
              <p className="t-cap text-label-2">Repos</p>
              <p className="t-headline tabular">{fmtClock(restLeft)}</p>
            </div>
            <button onClick={() => setRest(r => r && { ...r, end: Math.max(Date.now(), r.end - 15000) })} className="press h-9 rounded-full bg-fill px-3 t-sub font-semibold">−15</button>
            <button onClick={() => setRest(r => r && { ...r, end: r.end + 15000, total: r.total + 15 })} className="press h-9 rounded-full bg-fill px-3 t-sub font-semibold">+15</button>
            <button onClick={() => setRest(null)} aria-label="Passer" className="press grid h-9 w-9 place-items-center rounded-full bg-fill"><X size={17} /></button>
          </div>
        </div>
      )}

      <ExercisePicker open={picking} onClose={() => setPicking(false)} onPick={e => actions.addExerciseToWorkout(w.id, e.id)} />
    </div>
  );
}

function ExerciseMenu({ onRemove }: { onRemove: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(o => !o)} aria-label="Options" className="press grid h-8 w-8 place-items-center rounded-full bg-fill text-label-2"><Ellipsis size={18} /></button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="material absolute right-0 top-10 z-20 w-56 overflow-hidden rounded-[14px] shadow-[0_10px_40px_rgba(0,0,0,.15)] anim-fade">
            <button onClick={() => { setOpen(false); onRemove(); }} className="flex w-full items-center justify-between px-4 py-3 t-body text-red active:bg-fill">Retirer l'exercice <Trash2 size={18} /></button>
          </div>
        </>
      )}
    </div>
  );
}

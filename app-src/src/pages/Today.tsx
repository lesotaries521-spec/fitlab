import { useState } from 'react';
import { Play, Settings, Footprints, Plus, ChevronRight, Flame } from 'lucide-react';
import { actions, activeWorkout, dayFoods, finishedWorkouts, totals, trainedDays, useData } from '../lib/store';
import { averageNutri } from '../lib/foods';
import { go } from '../lib/router';
import { DAY, dayKey, fmtDateLong, fmtNumber, startOfDay, startOfWeek } from '../lib/utils';
import { Button, Card, IconButton, Page, Section, cx } from '../components/ui';
import { NutriBadge, Ring } from '../components/shared';
import { MacroBars } from './Nutrition';
import { StepSheet } from './Steps';

export function Today() {
  const d = useData();
  const active = activeWorkout(d);
  const done = finishedWorkouts(d);
  const trained = trainedDays(d);
  const today = dayKey();
  const [stepsOpen, setStepsOpen] = useState(false);

  // Pas
  const steps = d.steps[today] ?? 0;
  const stepGoal = d.settings.stepGoal;

  // Séances
  const weekStart = startOfWeek();
  const weekCount = done.filter(w => w.start >= weekStart).length;
  const yearCount = done.filter(w => new Date(w.start).getFullYear() === new Date().getFullYear()).length;
  const days = Array.from({ length: 7 }, (_, i) => {
    const t = weekStart + i * DAY;
    return { t, ok: trained.has(dayKey(t)), past: t < startOfDay(), today: t === startOfDay(), label: new Date(t).toLocaleDateString('fr-FR', { weekday: 'narrow' }) };
  });

  // Consommation
  const foods = dayFoods(today, d);
  const t = totals(foods);
  const goal = d.settings.calorieGoal;
  const left = goal - t.kcal;

  const templates = [...d.templates].sort((a, b) => (b.lastUsed ?? b.createdAt) - (a.lastUsed ?? a.createdAt)).slice(0, 6);
  const start = (tp?: (typeof d.templates)[number]) => { actions.startWorkout(tp); go('/workout'); };

  return (
    <Page eyebrow={fmtDateLong(Date.now())} title={d.settings.name ? `Bonjour ${d.settings.name}` : "Aujourd'hui"}
      trailing={<IconButton label="Réglages" onClick={() => go('/settings')}><Settings size={18} /></IconButton>}>

      <div className="mb-8 grid grid-cols-2 gap-3">
        {/* Pas */}
        <Card className="p-4 anim-in" onClick={() => go('/steps')}>
          <div className="mb-3 flex items-center justify-between">
            <p className="t-headline">Pas</p>
            <button onClick={e => { e.stopPropagation(); setStepsOpen(true); }} aria-label="Saisir mes pas" className="press grid h-7 w-7 place-items-center rounded-full bg-accent-soft text-accent"><Plus size={16} /></button>
          </div>
          <div className="flex items-center gap-3">
            <Ring value={steps} max={stepGoal} size={58} stroke={7}><Footprints size={18} className="text-accent" /></Ring>
            <div className="min-w-0">
              <p className="text-[24px] leading-7 font-semibold tracking-tight tabular">{fmtNumber(steps)}</p>
              <p className="t-foot text-label-2">/ {fmtNumber(stepGoal)}</p>
            </div>
          </div>
        </Card>

        {/* Séances */}
        <Card className="p-4 anim-in" onClick={() => go('/lockin')}>
          <div className="mb-3 flex items-center justify-between">
            <p className="t-headline">Séances</p>
            <Flame size={18} className="text-accent" />
          </div>
          <p className="text-[24px] leading-7 font-semibold tracking-tight tabular">{weekCount}<span className="ml-1 t-foot font-normal text-label-2">cette semaine</span></p>
          <div className="mt-2.5 flex justify-between">
            {days.map(x => (
              <span key={x.t} title={x.label} className={cx('h-[18px] w-[14px] rounded-[4px]', x.ok ? 'bg-[#22b573]' : x.past ? 'bg-[#f0452b]/80' : 'bg-fill', x.today && !x.ok && 'ring-1 ring-label-3')} />
            ))}
          </div>
          <p className="mt-2 t-foot text-label-2">{yearCount} cette année</p>
        </Card>
      </div>

      {/* Consommation */}
      <Section title="Consommation" action={<a href="#/nutrition" className="flex items-center t-sub text-accent">Détail <ChevronRight size={16} /></a>}>
        <div className="overflow-hidden rounded-[22px] p-5 text-white" style={{ background: 'radial-gradient(120% 100% at 0% 0%, #4a2414 0%, #24130c 60%, #150c08 100%)' }}>
          <div className="flex items-center gap-4">
            <Ring value={t.kcal} max={goal} size={92} stroke={9} color={left < 0 ? '#ff5a3c' : '#ff7a3d'} track="rgba(255,255,255,.14)">
              <div className="text-center leading-tight">
                <p className="text-[20px] font-bold tabular">{fmtNumber(Math.abs(Math.round(left)))}</p>
                <p className="text-[10px] text-white/65">{left >= 0 ? 'restantes' : 'en trop'}</p>
              </div>
            </Ring>
            <div className="flex-1">
              <p className="t-foot text-white/60">Mangé aujourd'hui</p>
              <p className="tabular"><span className="text-[28px] leading-8 font-semibold">{fmtNumber(Math.round(t.kcal))}</span><span className="ml-1 t-sub text-white/60">/ {fmtNumber(goal)} kcal</span></p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="t-foot text-white/60">Nutri-Score moyen</span>
                {averageNutri(foods) ? <NutriBadge grade={averageNutri(foods)} /> : <span className="t-foot text-white/40">—</span>}
              </div>
            </div>
          </div>
          <div className="mt-5"><MacroBars t={t} goal={goal} dark /></div>
          <Button size="md" className="mt-5 w-full !bg-white/12 !text-white" onClick={() => go('/nutrition?add=1')}><Plus size={17} /> Ajouter un aliment</Button>
        </div>
      </Section>

      {/* Entraînement */}
      <Section title="Entraînement">
        {active ? (
          <Card className="p-5" onClick={() => go('/workout')}>
            <p className="t-foot font-semibold uppercase tracking-wide text-accent">En cours</p>
            <p className="mt-1 t-title">{active.name}</p>
            <Button className="mt-4 w-full"><Play size={18} fill="currentColor" /> Reprendre</Button>
          </Card>
        ) : (
          <>
            <Button className="w-full" onClick={() => start()}><Play size={18} fill="currentColor" /> Démarrer une séance</Button>
            {templates.length > 0 && (
              <div className="no-scrollbar -mx-5 mt-3 flex gap-2.5 overflow-x-auto px-5 pb-1">
                {templates.map(tp => (
                  <button key={tp.id} onClick={() => start(tp)} className="press w-40 shrink-0 rounded-[16px] bg-surface p-3.5 text-left">
                    <p className="truncate t-headline">{tp.name}</p>
                    <p className="t-foot text-label-2">{tp.exercises.length} exercice{tp.exercises.length > 1 ? 's' : ''}</p>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </Section>

      <StepSheet day={stepsOpen ? today : null} onClose={() => setStepsOpen(false)} />
    </Page>
  );
}

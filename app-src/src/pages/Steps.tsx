import { useState } from 'react';
import { Footprints, Plus, Target, Trophy, TrendingUp } from 'lucide-react';
import { actions, useData } from '../lib/store';
import { DAY, dayKey, fmtNumber, haptic, keyToTime, startOfDay } from '../lib/utils';
import { Button, Card, Page, Section, Segmented, Sheet, Stat, cx, toast } from '../components/ui';
import { NumField, Ring } from '../components/shared';
import { stepKcal } from './Nutrition';

const km = (steps: number) => (steps * 0.75) / 1000;

export function Steps() {
  const d = useData();
  const goal = d.settings.stepGoal;
  const today = dayKey();
  const [edit, setEdit] = useState<string | null>(null);
  const [goalSheet, setGoalSheet] = useState(false);
  const steps = d.steps[today] ?? 0;

  const last = (n: number) => Array.from({ length: n }, (_, i) => dayKey(startOfDay() - (n - 1 - i) * DAY));
  const week = last(7);
  const month = last(30).map(k => d.steps[k] ?? 0);
  const logged = month.filter(Boolean);
  const avg = logged.length ? Math.round(logged.reduce((a, b) => a + b, 0) / logged.length) : 0;
  const best = Math.max(0, ...Object.values(d.steps));
  const reached = week.filter(k => (d.steps[k] ?? 0) >= goal).length;
  let streak = 0;
  for (let t = startOfDay() - ((d.steps[today] ?? 0) >= goal ? 0 : DAY); (d.steps[dayKey(t)] ?? 0) >= goal; t -= DAY) streak++;
  const max = Math.max(goal * 1.15, ...week.map(k => d.steps[k] ?? 0));

  return (
    <Page title="Pas" trailing={<Button size="sm" variant="tinted" onClick={() => setGoalSheet(true)}><Target size={15} /> Objectif</Button>}>
      <Card className="mb-6 flex flex-col items-center p-6 anim-in">
        <Ring value={steps} max={goal} size={190} stroke={16}>
          <div className="text-center">
            <Footprints size={22} className="mx-auto mb-1 text-accent" />
            <p className="text-[38px] leading-none font-bold tracking-tight tabular">{fmtNumber(steps)}</p>
            <p className="mt-1 t-foot text-label-2">sur {fmtNumber(goal)}</p>
          </div>
        </Ring>
        <div className="mt-5 grid w-full grid-cols-2 gap-4 text-center">
          <Stat label="Distance ≈" value={fmtNumber(km(steps), 1)} unit="km" />
          <Stat label="Dépense ≈" value={fmtNumber(stepKcal(steps))} unit="kcal" />
        </div>
        <Button className="mt-5 w-full" onClick={() => setEdit(today)}><Plus size={18} /> Saisir mes pas du jour</Button>
      </Card>

      <Section title="7 derniers jours" footer={`Pointillés : objectif de ${fmtNumber(goal)} pas. Touche une barre pour modifier ce jour.`}>
        <Card className="p-5">
          <div className="relative flex h-44 items-end gap-2.5">
            <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-accent/60" style={{ bottom: `calc(22px + (100% - 44px) * ${goal / max})` }}>
            </div>
            {week.map(k => {
              const v = d.steps[k] ?? 0;
              const isToday = k === today;
              return (
                <button key={k} onClick={() => setEdit(k)} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="t-cap tabular text-label-2">{v ? (v >= 1000 ? `${fmtNumber(v / 1000, 1)}k` : v) : ''}</span>
                  <span className={cx('w-full rounded-[7px] transition-all duration-700', v >= goal ? 'bg-accent' : v ? 'bg-accent/45' : 'bg-fill')}
                    style={{ height: `calc((100% - 44px) * ${Math.max(v ? 0.04 : 0.02, v / max)})` }} />
                  <span className={cx('t-cap', isToday ? 'font-bold text-label' : 'text-label-2')}>
                    {new Date(keyToTime(k)).toLocaleDateString('fr-FR', { weekday: 'narrow' }).toUpperCase()}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      </Section>

      <Section title="Statistiques">
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4"><TrendingUp size={18} className="mb-2 text-accent" /><Stat label="Moyenne 30 jours" value={fmtNumber(avg)} /></Card>
          <Card className="p-4"><Trophy size={18} className="mb-2 text-accent" /><Stat label="Meilleur jour" value={fmtNumber(best)} /></Card>
          <Card className="p-4"><Target size={18} className="mb-2 text-accent" /><Stat label="Objectif atteint" value={`${reached}/7`} unit="jours" /></Card>
          <Card className="p-4"><Footprints size={18} className="mb-2 text-accent" /><Stat label="Série objectif" value={streak} unit={streak > 1 ? 'jours' : 'jour'} /></Card>
        </div>
      </Section>

      <p className="px-1 t-foot text-label-2">Sur iPhone, ton total est dans l'app Santé → Parcourir → Activité → Pas. Recopie-le ici le soir : ça prend 5 secondes.</p>

      <StepSheet day={edit} onClose={() => setEdit(null)} />
      <GoalSheet open={goalSheet} onClose={() => setGoalSheet(false)} />
    </Page>
  );
}

export function StepSheet({ day, onClose }: { day: string | null; onClose: () => void }) {
  const d = useData();
  const current = day ? d.steps[day] ?? 0 : 0;
  const [mode, setMode] = useState<'set' | 'add'>('set');
  const [v, setV] = useState<number | null>(null);
  const label = day ? (day === dayKey() ? "Aujourd'hui" : new Date(keyToTime(day)).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) : '';
  const save = () => {
    if (!day) return;
    actions.setSteps(day, mode === 'add' ? current + (v ?? 0) : v);
    haptic(10); toast('Pas enregistrés'); setV(null); onClose();
  };
  return (
    <Sheet open={!!day} onClose={() => { setV(null); onClose(); }} title="Pas" action={save} actionLabel="OK" actionDisabled={v === null && mode === 'add'}>
      <p className="mb-3 text-center t-sub text-label-2 first-letter:uppercase">{label} · actuellement {fmtNumber(current)}</p>
      <Segmented value={mode} onChange={setMode} className="mb-4" options={[{ value: 'set', label: 'Total du jour' }, { value: 'add', label: 'Ajouter' }]} />
      <div className="py-4 text-center">
        <NumField value={v} onChange={setV} placeholder={mode === 'set' ? String(current || 8000) : '2000'} className="!h-20 !text-[44px] font-semibold" autoFocus />
        <p className="mt-2 t-sub text-label-2">pas</p>
      </div>
      {mode === 'set' && current > 0 && <button onClick={() => { if (day) actions.setSteps(day, null); setV(null); onClose(); }} className="mx-auto block t-sub text-red">Effacer ce jour</button>}
    </Sheet>
  );
}

function GoalSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const d = useData();
  const [v, setV] = useState<number | null>(d.settings.stepGoal);
  return (
    <Sheet open={open} onClose={onClose} title="Objectif de pas" actionLabel="OK" actionDisabled={!v || v < 1000}
      action={() => { if (v) actions.setSettings({ stepGoal: Math.round(v) }); onClose(); }}>
      <div className="py-6 text-center">
        <NumField value={v} onChange={setV} className="!h-20 !text-[44px] font-semibold" />
        <p className="mt-2 t-sub text-label-2">pas par jour</p>
      </div>
      <div className="flex justify-center gap-2">{[6000, 8000, 10000, 12000].map(x => <button key={x} onClick={() => setV(x)} className="press h-8 rounded-full bg-fill px-3 t-sub">{fmtNumber(x)}</button>)}</div>
    </Sheet>
  );
}

import { Heart, NotebookPen, Trash2, Copy, Footprints, Flame } from 'lucide-react';
import { actions, exerciseById, finishedWorkouts, trainedDays, useData, workoutCardio, workoutVolume } from '../lib/store';
import { go, type Route } from '../lib/router';
import { DAY, dayKey, fmtDateLong, fmtDuration, fmtNumber, fmtTime, pace, relDays, startOfDay } from '../lib/utils';
import { Button, Card, Empty, IconButton, List, Page, Row, Section, Stat, confirm, cx, toast } from '../components/ui';

const GREEN = '#22b573';
const RED = '#f0452b';
const MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

/** Grille annuelle façon « Lock in » : vert = entraîné, rouge = manqué. */
function YearCard({ year, trained, start }: { year: number; trained: Map<string, unknown[]>; start: number }) {
  const today = startOfDay();
  const jan1 = new Date(year, 0, 1).getTime();
  const offset = (new Date(jan1).getDay() + 6) % 7; // lundi = 0
  const days = Math.round((new Date(year + 1, 0, 1).getTime() - jan1) / DAY);
  const cell = 5.6, gap = 1.6, step = cell + gap;
  const cols = Math.ceil((days + offset) / 7);
  const W = cols * step, H = 7 * step;
  let count = 0;
  const cells = Array.from({ length: days }, (_, i) => {
    const t = new Date(year, 0, 1 + i).getTime();
    const k = dayKey(t);
    const did = trained.has(k);
    if (did) count += (trained.get(k) as unknown[]).length;
    const idx = i + offset;
    let fill = 'rgba(255,255,255,.07)'; // à venir
    if (did) fill = GREEN;
    else if (t < today && t >= startOfDay(start)) fill = RED;
    else if (t < startOfDay(start)) fill = 'rgba(255,255,255,.035)';
    return { x: Math.floor(idx / 7) * step, y: (idx % 7) * step, fill, k, today: t === today };
  });
  const monthX = MONTHS.map((_, m) => {
    const i = Math.round((new Date(year, m, 1).getTime() - jan1) / DAY) + offset;
    return Math.floor(i / 7) * step;
  });

  return (
    <div className="rounded-[22px] bg-[#1c1c1e] p-5 text-white anim-in">
      <div className="mb-3 flex items-baseline justify-between">
        <span className="text-[30px] font-bold tracking-tight tabular">{year}</span>
        <span className="t-sub text-white/60 tabular">{count} séance{count > 1 ? 's' : ''}</span>
      </div>
      <svg viewBox={`0 -9 ${W} ${H + 9}`} className="w-full" role="img" aria-label={`${count} séances en ${year}`}>
        {monthX.map((x, m) => <text key={m} x={x} y={-2.5} fontSize="5.2" fill="rgba(255,255,255,.55)">{MONTHS[m]}</text>)}
        {cells.map(c => (
          <rect key={c.k} x={c.x} y={c.y} width={cell} height={cell} rx="1.2" fill={c.fill}
            stroke={c.today ? '#fff' : 'none'} strokeWidth={c.today ? 0.6 : 0}
            onClick={() => { const w = trained.get(c.k) as { id: string }[] | undefined; if (w?.[0]) go(`/journal/${w[0].id}`); }} />
        ))}
      </svg>
      <div className="mt-3 flex items-center gap-4 t-foot text-white/60">
        <span>Jours</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: RED }} /> Manqué</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: GREEN }} /> Entraîné</span>
      </div>
    </div>
  );
}

export function LockIn() {
  const d = useData();
  const all = finishedWorkouts(d);
  const trained = trainedDays(d);
  const start = d.settings.startedAt ?? Date.now();
  const now = new Date();
  const firstYear = Math.min(new Date(start).getFullYear(), ...all.map(w => new Date(w.start).getFullYear()));
  const years = Array.from({ length: now.getFullYear() - firstYear + 1 }, (_, i) => now.getFullYear() - i);

  // Série : jours consécutifs avec séance (aujourd'hui compte s'il est déjà fait)
  let streak = 0;
  let t = startOfDay();
  if (!trained.has(dayKey(t))) t -= DAY;
  while (trained.has(dayKey(t))) { streak++; t -= DAY; }
  const yStart = Math.max(new Date(now.getFullYear(), 0, 1).getTime(), startOfDay(start));
  const elapsed = Math.max(1, Math.round((startOfDay() - yStart) / DAY) + 1);
  const daysTrained = [...trained.keys()].filter(k => new Date(k).getFullYear() === now.getFullYear()).length;

  return (
    <Page title="Lock in.">
      <Card className="mb-6 grid grid-cols-3 gap-4 p-5 anim-in">
        <div>
          <p className="t-foot text-label-2">Série</p>
          <p className="flex items-center gap-1 tabular"><Flame size={20} className="text-accent" /><span className="text-[26px] leading-8 font-semibold">{streak}</span><span className="t-sub text-label-2">j</span></p>
        </div>
        <Stat label="Jours actifs" value={daysTrained} />
        <Stat label="Régularité" value={Math.round((daysTrained / elapsed) * 100)} unit="%" />
      </Card>

      <div className="mb-8 space-y-4">
        {years.map(y => <YearCard key={y} year={y} trained={trained} start={start} />)}
      </div>

      <Section title="Dernières séances">
        {all.length ? (
          <List>
            {all.slice(0, 8).map(w => {
              const vol = workoutVolume(w), c = workoutCardio(w);
              return (
                <Row key={w.id} href={`#/journal/${w.id}`} chevron title={<span className="flex items-center gap-1.5">{w.name}{w.favorite && <Heart size={13} className="fill-accent text-accent" />}</span>}
                  subtitle={`${relDays(w.start)} · ${fmtDuration((w.end ?? w.start) - w.start)}${vol ? ` · ${fmtNumber(vol)} kg` : ''}${c.km ? ` · ${fmtNumber(c.km, 1)} km` : ''}`} />
              );
            })}
          </List>
        ) : <Card><Empty icon={<NotebookPen size={30} />} title="Aucune séance pour l'instant" text="Chaque séance terminée colore une case en vert." /></Card>}
      </Section>
    </Page>
  );
}

export function WorkoutDetail({ id, route }: { id: string; route: Route }) {
  const d = useData();
  const w = d.workouts.find(x => x.id === id);
  if (!w) return <Page title="Séance" backLabel="Lock in"><Empty icon={<NotebookPen size={30} />} title="Séance introuvable" /></Page>;
  const justDone = route.query.get('done') === '1';
  const vol = workoutVolume(w), c = workoutCardio(w);
  const sets = w.exercises.reduce((s, e) => s + e.sets.length, 0);
  const dur = (w.end ?? w.start) - w.start;

  async function remove() {
    if (await confirm({ title: 'Supprimer cette séance ?', message: 'Sa case redeviendra rouge dans Lock in.', confirmLabel: 'Supprimer la séance', destructive: true })) {
      actions.deleteWorkout(w!.id); toast('Séance supprimée'); go('/lockin');
    }
  }

  return (
    <Page eyebrow={`${fmtDateLong(w.start)} · ${fmtTime(w.start)}`} title={w.name} backLabel={justDone ? undefined : 'Lock in'}
      trailing={<>
        <IconButton label={w.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} onClick={() => actions.updateWorkout(w.id, x => { x.favorite = !x.favorite; })}>
          <Heart size={17} className={cx(w.favorite && 'fill-accent text-accent')} />
        </IconButton>
        {justDone && <Button size="sm" onClick={() => go('/')}>OK</Button>}
      </>}>

      {justDone && (
        <Card className="mb-6 p-5 text-center anim-in">
          <p className="text-[40px] leading-none">🟩</p>
          <p className="mt-2 t-title">Journée validée</p>
          <p className="t-sub text-label-2">Une case de plus en vert dans Lock in.</p>
        </Card>
      )}

      <Card className="mb-8 grid grid-cols-3 gap-4 p-5 anim-in">
        <Stat label="Durée" value={dur < 3600_000 ? Math.round(dur / 60000) : fmtDuration(dur)} unit={dur < 3600_000 ? 'min' : undefined} />
        {vol > 0 ? <Stat label="Volume" value={fmtNumber(vol)} unit="kg" /> : <Stat label="Distance" value={fmtNumber(c.km, 1)} unit="km" />}
        {vol > 0 ? <Stat label="Séries" value={sets} /> : <Stat label="Allure" value={pace(c.minutes, c.km)?.replace('/km', '') ?? '–'} />}
      </Card>

      <Section title="Exercices">
        <div className="space-y-3">
          {w.exercises.map(e => (
            <Card key={e.id} className="p-4">
              <p className="mb-2 t-headline">{exerciseById(e.exerciseId, d)?.name ?? 'Exercice'}</p>
              {e.cardio ? (
                <p className="flex items-center gap-2 t-sub text-label-2"><Footprints size={15} /> {e.cardio.km ?? '–'} km · {e.cardio.minutes ?? '–'} min{pace(e.cardio.minutes, e.cardio.km) && ` · ${pace(e.cardio.minutes, e.cardio.km)}`}</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {e.sets.map((s, i) => <span key={i} className="rounded-[8px] bg-fill px-2.5 py-1 t-foot tabular">{s.weight ?? 0} kg × {s.reps ?? 0}</span>)}
                </div>
              )}
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Notes">
        <textarea defaultValue={w.notes} key={w.id} onBlur={e => actions.updateWorkout(w.id, x => { x.notes = e.target.value; })}
          placeholder="Ressenti, énergie, sommeil…" className="min-h-24 w-full resize-none rounded-[18px] bg-surface p-4 t-body outline-none placeholder:text-label-3" />
      </Section>

      <div className="space-y-3">
        <Button variant="gray" className="w-full" onClick={() => { actions.saveWorkoutAsTemplate(w); toast('Enregistrée dans « Mes séances »'); }}><Copy size={17} /> Enregistrer comme séance type</Button>
        <Button variant="destructive" className="w-full" onClick={remove}><Trash2 size={17} /> Supprimer la séance</Button>
      </div>
    </Page>
  );
}

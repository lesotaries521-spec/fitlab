import { useState } from 'react';
import { Heart, NotebookPen, Camera, Trophy, Trash2, Copy, Footprints, Plus } from 'lucide-react';
import { actions, exerciseById, finishedWorkouts, useData, workoutCardio, workoutRecords, workoutVolume } from '../lib/store';
import { go, type Route } from '../lib/router';
import { fmtDateLong, fmtDuration, fmtMonth, fmtNumber, fmtTime, pace, relDays } from '../lib/utils';
import { Button, Card, Empty, IconButton, Page, Section, Segmented, Stat, confirm, cx, toast } from '../components/ui';
import { AddPhotoSheet, PhotoImg, useUnlocked } from '../components/shared';

export function Journal() {
  const d = useData();
  const [filter, setFilter] = useState<'all' | 'fav' | 'photos'>('all');
  const unlocked = useUnlocked();
  const all = finishedWorkouts(d);
  const list = all.filter(w => filter === 'all' || (filter === 'fav' ? w.favorite : d.photos.some(p => p.workoutId === w.id)));
  const groups = list.reduce<Record<string, typeof list>>((acc, w) => { (acc[fmtMonth(w.start)] ??= []).push(w); return acc; }, {});

  return (
    <Page title="Journal" subtitle={`${all.length} séance${all.length > 1 ? 's' : ''}`}>
      <Segmented value={filter} onChange={setFilter} className="mb-6" options={[{ value: 'all', label: 'Toutes' }, { value: 'fav', label: 'Favoris' }, { value: 'photos', label: 'Avec photos' }]} />
      {!list.length && <Card><Empty icon={<NotebookPen size={30} />} title={all.length ? 'Rien ici' : 'Ton journal est vide'} text={all.length ? 'Aucune séance ne correspond à ce filtre.' : 'Chaque séance terminée devient un album : performances, notes et photos.'} /></Card>}
      {Object.entries(groups).map(([month, ws]) => (
        <Section key={month} title={month}>
          <div className="space-y-3">
            {ws.map(w => {
              const photos = d.photos.filter(p => p.workoutId === w.id);
              const vol = workoutVolume(w), c = workoutCardio(w);
              return (
                <Card key={w.id} onClick={() => go(`/journal/${w.id}`)} className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="t-foot text-label-2">{relDays(w.start)} · {fmtTime(w.start)}</p>
                      <p className="flex items-center gap-1.5 t-headline">{w.name}{w.favorite && <Heart size={14} className="fill-accent text-accent" />}</p>
                      <p className="mt-0.5 t-sub text-label-2">
                        {fmtDuration((w.end ?? w.start) - w.start)}
                        {vol > 0 && ` · ${fmtNumber(vol)} kg`}
                        {c.km > 0 && ` · ${fmtNumber(c.km, 1)} km`}
                      </p>
                    </div>
                  </div>
                  {photos.length > 0 && (
                    unlocked ? (
                      <div className="mt-3 flex gap-1.5">
                        {photos.slice(0, 4).map(p => <PhotoImg key={p.id} id={p.id} className="h-16 w-16 rounded-[8px]" />)}
                        {photos.length > 4 && <span className="grid h-16 w-16 place-items-center rounded-[8px] bg-fill t-sub text-label-2">+{photos.length - 4}</span>}
                      </div>
                    ) : <p className="mt-2 flex items-center gap-1.5 t-foot text-label-2"><Camera size={14} /> {photos.length} photo{photos.length > 1 ? 's' : ''} (verrouillées)</p>
                  )}
                </Card>
              );
            })}
          </div>
        </Section>
      ))}
    </Page>
  );
}

export function WorkoutDetail({ id, route }: { id: string; route: Route }) {
  const d = useData();
  const w = d.workouts.find(x => x.id === id);
  const [adding, setAdding] = useState(false);
  const unlocked = useUnlocked();
  if (!w) return <Page title="Séance" backLabel="Journal"><Empty icon={<NotebookPen size={30} />} title="Séance introuvable" /></Page>;

  const justDone = route.query.get('done') === '1';
  const photos = d.photos.filter(p => p.workoutId === w.id).sort((a, b) => a.takenAt - b.takenAt);
  const vol = workoutVolume(w), c = workoutCardio(w);
  const records = workoutRecords(w, d);
  const sets = w.exercises.reduce((s, e) => s + e.sets.length, 0);

  async function remove() {
    if (await confirm({ title: 'Supprimer cette séance ?', message: 'Ses photos restent dans ta galerie.', confirmLabel: 'Supprimer la séance', destructive: true })) {
      actions.deleteWorkout(w!.id); toast('Séance supprimée'); go('/journal');
    }
  }

  return (
    <Page eyebrow={fmtDateLong(w.start)} title={w.name} backLabel={justDone ? undefined : 'Journal'}
      trailing={<>
        <IconButton label={w.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} onClick={() => actions.updateWorkout(w.id, x => { x.favorite = !x.favorite; })}>
          <Heart size={17} className={cx(w.favorite && 'fill-accent text-accent')} />
        </IconButton>
        {justDone && <Button size="sm" onClick={() => go('/')}>OK</Button>}
      </>}>

      {justDone && (
        <Card className="mb-6 p-5 text-center anim-in">
          <p className="text-[40px] leading-none">💪</p>
          <p className="mt-2 t-title">Séance terminée</p>
          <p className="t-sub text-label-2">{records.length ? `${records.length} nouveau${records.length > 1 ? 'x' : ''} record${records.length > 1 ? 's' : ''} !` : 'Bien joué, chaque séance compte.'}</p>
          <Button variant="tinted" size="md" className="mt-4" onClick={() => setAdding(true)}><Camera size={17} /> Ajouter une photo</Button>
        </Card>
      )}

      <Card className="mb-8 grid grid-cols-3 gap-4 p-5 anim-in">
        <Stat label="Durée" value={fmtDuration((w.end ?? w.start) - w.start).replace(' min', '')} unit={((w.end ?? w.start) - w.start) < 3600_000 ? 'min' : undefined} />
        {vol > 0 ? <Stat label="Volume" value={fmtNumber(vol)} unit="kg" /> : <Stat label="Distance" value={fmtNumber(c.km, 1)} unit="km" />}
        {vol > 0 ? <Stat label="Séries" value={sets} /> : <Stat label="Allure" value={pace(c.minutes, c.km)?.replace('/km', '') ?? '–'} />}
      </Card>

      <Section title="Photos" action={unlocked ? <button onClick={() => setAdding(true)} className="flex items-center gap-1 t-sub text-accent"><Plus size={16} /> Ajouter</button> : undefined}>
        {!unlocked ? (
          <Card className="p-4 t-sub text-label-2" onClick={() => go('/photos')}>Photos verrouillées · Touche pour déverrouiller</Card>
        ) : photos.length ? (
          <div className="grid grid-cols-3 gap-1 overflow-hidden rounded-[14px]">
            {photos.map(p => <a key={p.id} href={`#/photo/${p.id}`}><PhotoImg id={p.id} className="aspect-square w-full" /></a>)}
          </div>
        ) : (
          <Card className="p-4"><button onClick={() => setAdding(true)} className="flex w-full items-center gap-3 text-left"><Camera size={20} className="text-accent" /><span className="t-body">Ajouter une photo à cette séance</span></button></Card>
        )}
      </Section>

      <Section title="Exercices">
        <div className="space-y-3">
          {w.exercises.map(e => {
            const ex = exerciseById(e.exerciseId, d);
            const pr = records.includes(e.exerciseId);
            return (
              <Card key={e.id} className="p-4">
                <div className="mb-2 flex items-center gap-2">
                  <a href={`#/exercise/${e.exerciseId}`} className="min-w-0 flex-1 truncate t-headline">{ex?.name ?? 'Exercice'}</a>
                  {pr && <span className="flex items-center gap-1 rounded-full bg-green-soft px-2 py-0.5 t-cap font-semibold text-green"><Trophy size={12} /> Record</span>}
                </div>
                {e.cardio ? (
                  <p className="flex items-center gap-2 t-sub text-label-2"><Footprints size={15} /> {e.cardio.km ?? '–'} km · {e.cardio.minutes ?? '–'} min{pace(e.cardio.minutes, e.cardio.km) && ` · ${pace(e.cardio.minutes, e.cardio.km)}`}</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {e.sets.map((s, i) => <span key={i} className="rounded-[8px] bg-fill px-2.5 py-1 t-foot tabular">{s.weight ?? 0} kg × {s.reps ?? 0}</span>)}
                  </div>
                )}
              </Card>
            );
          })}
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

      <AddPhotoSheet open={adding} onClose={() => setAdding(false)} defaultKind="session" workoutId={w.id} />
    </Page>
  );
}

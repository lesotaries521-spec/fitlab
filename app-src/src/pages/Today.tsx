import { Play, Settings, Lock, Camera, ArrowLeftRight, ChevronRight, Scale, Images } from 'lucide-react';
import { actions, activeWorkout, finishedWorkouts, useData, workoutCardio, workoutVolume } from '../lib/store';
import { go } from '../lib/router';
import { DAY, fmtDateLong, fmtDuration, fmtNumber, relDays, startOfDay, startOfWeek } from '../lib/utils';
import { Button, Card, IconButton, Page, Row, List, Section, Stat, cx } from '../components/ui';
import { PhotoImg, useUnlocked } from '../components/shared';

export function Today() {
  const d = useData();
  const active = activeWorkout(d);
  const done = finishedWorkouts(d);
  const unlocked = useUnlocked();

  const weekStart = startOfWeek();
  const week = done.filter(w => w.start >= weekStart);
  const volume = week.reduce((s, w) => s + workoutVolume(w), 0);
  const km = week.reduce((s, w) => s + workoutCardio(w).km, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const t = weekStart + i * DAY;
    return { t, trained: done.some(w => startOfDay(w.start) === t), today: t === startOfDay(), label: new Date(t).toLocaleDateString('fr-FR', { weekday: 'narrow' }) };
  });

  const templates = [...d.templates].sort((a, b) => (b.lastUsed ?? b.createdAt) - (a.lastUsed ?? a.createdAt)).slice(0, 6);
  const photos = [...d.photos].sort((a, b) => b.takenAt - a.takenAt);
  const lastPhoto = photos[0];
  const body = photos.filter(p => p.kind === 'body');
  const sinceStart = d.settings.trackingStart ? Math.floor((Date.now() - d.settings.trackingStart) / DAY) : null;
  const lastW = d.weights[d.weights.length - 1];
  const prevW = d.weights[d.weights.length - 2];
  const last = done[0];

  function start(t?: (typeof d.templates)[number]) {
    actions.startWorkout(t);
    go('/workout');
  }

  return (
    <Page eyebrow={fmtDateLong(Date.now())} title={d.settings.name ? `Bonjour ${d.settings.name}` : "Aujourd'hui"}
      trailing={<IconButton label="Réglages" onClick={() => go('/settings')}><Settings size={18} /></IconButton>}>

      {active ? (
        <Card className="mb-8 p-5 anim-in" onClick={() => go('/workout')}>
          <p className="t-foot font-semibold uppercase tracking-wide text-accent">En cours</p>
          <p className="mt-1 t-title">{active.name}</p>
          <p className="t-sub text-label-2">Commencée à {new Date(active.start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
          <Button className="mt-4 w-full"><Play size={18} fill="currentColor" /> Reprendre</Button>
        </Card>
      ) : (
        <Section>
          <Button className="w-full" onClick={() => start()}><Play size={18} fill="currentColor" /> Démarrer une séance</Button>
          {templates.length > 0 && (
            <div className="no-scrollbar -mx-5 mt-3 flex gap-2.5 overflow-x-auto px-5 pb-1">
              {templates.map(t => (
                <button key={t.id} onClick={() => start(t)} className="press w-40 shrink-0 rounded-[16px] bg-surface p-3.5 text-left">
                  <p className="truncate t-headline">{t.name}</p>
                  <p className="t-foot text-label-2">{t.type} · {t.exercises.length} exercice{t.exercises.length > 1 ? 's' : ''}</p>
                </button>
              ))}
            </div>
          )}
        </Section>
      )}

      <Section title="Cette semaine">
        <Card className="p-5">
          <div className="grid grid-cols-3 gap-4">
            <Stat label="Séances" value={week.length} />
            <Stat label="Volume" value={volume >= 1000 ? fmtNumber(volume / 1000, 1) : fmtNumber(volume)} unit={volume >= 1000 ? 't' : 'kg'} />
            <Stat label="Cardio" value={fmtNumber(km, 1)} unit="km" />
          </div>
          <div className="mt-5 flex justify-between">
            {days.map(x => (
              <div key={x.t} className="flex flex-col items-center gap-1.5">
                <span className={cx('h-2 w-8 rounded-full', x.trained ? 'bg-accent' : 'bg-fill')} />
                <span className={cx('t-cap', x.today ? 'font-bold text-label' : 'text-label-2')}>{x.label.toUpperCase()}</span>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <Section title="Mon évolution photo" action={unlocked && body.length > 1 ? <a href="#/compare" className="t-sub text-accent">Comparer</a> : undefined}>
        {!unlocked ? (
          <Card className="flex items-center gap-4 p-5" onClick={() => go('/photos')}>
            <span className="grid h-12 w-12 place-items-center rounded-full bg-fill"><Lock size={20} className="text-label-2" /></span>
            <div className="flex-1"><p className="t-headline">Espace privé</p><p className="t-foot text-label-2">Déverrouille pour voir tes photos</p></div>
            <ChevronRight size={18} className="text-label-3" />
          </Card>
        ) : lastPhoto ? (
          <Card onClick={() => go('/photos')}>
            <div className="flex">
              <PhotoImg id={lastPhoto.id} className="h-36 w-24 shrink-0" />
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <p className="t-foot text-label-2">Dernière photo · {relDays(lastPhoto.takenAt)}</p>
                  <p className="mt-1 t-headline">{photos.length} photo{photos.length > 1 ? 's' : ''}</p>
                  {sinceStart !== null && <p className="t-sub text-label-2">Suivi depuis {sinceStart} jour{sinceStart > 1 ? 's' : ''}</p>}
                </div>
                <div className="flex gap-2">
                  {body.length > 1 && <Button size="sm" variant="tinted" onClick={e => { e.stopPropagation(); go('/compare'); }}><ArrowLeftRight size={15} /> Comparer</Button>}
                  <Button size="sm" variant="gray" aria-label="Ajouter une photo" onClick={e => { e.stopPropagation(); go('/photos?add=1'); }}><Camera size={15} />{body.length > 1 ? '' : ' Ajouter'}</Button>
                </div>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="p-5 text-center">
            <Images size={28} className="mx-auto mb-2 text-label-3" />
            <p className="t-headline">Commence ton suivi visuel</p>
            <p className="mx-auto mt-1 max-w-xs t-sub text-label-2">Une photo de face aujourd'hui, et compare dans 30 jours.</p>
            <Button size="md" variant="tinted" className="mt-4" onClick={() => go('/photos?add=body')}><Camera size={17} /> Ajouter une photo</Button>
          </Card>
        )}
      </Section>

      <Section title="Récemment">
        <List>
          {last ? (
            <Row href={`#/journal/${last.id}`} title={last.name} subtitle={`${relDays(last.start)} · ${fmtDuration((last.end ?? last.start) - last.start)}`} chevron
              icon={<Play size={15} fill="currentColor" />} />
          ) : <Row title="Aucune séance pour l'instant" subtitle="Ta première séance apparaîtra ici" />}
          <Row href="#/progress?tab=body" title="Poids" icon={<Scale size={16} />} iconBg="bg-[#5e6ad2]" chevron
            value={lastW ? `${fmtNumber(lastW.kg, 1)} kg` : 'Ajouter'}
            subtitle={lastW && prevW ? `${lastW.kg - prevW.kg >= 0 ? '+' : ''}${fmtNumber(lastW.kg - prevW.kg, 1)} kg depuis la dernière pesée` : undefined} />
        </List>
      </Section>
    </Page>
  );
}

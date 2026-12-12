import { useEffect, useState } from 'react';
import { Plus, ChartLine, Scale, Ruler, Trash2 } from 'lucide-react';
import { actions, exerciseById, exerciseHistory, finishedWorkouts, useData } from '../lib/store';
import type { Route } from '../lib/router';
import { fmtDate, fmtNumber, pace, relDays } from '../lib/utils';
import type { MeasureEntry } from '../lib/types';
import { Button, Card, Empty, List, Page, Row, Section, Segmented, Sheet, Stat, confirm, cx } from '../components/ui';
import { LineChart, NumField } from '../components/shared';

export function Progress({ route }: { route: Route }) {
  const [tab, setTab] = useState<'ex' | 'body'>(route.query.get('tab') === 'body' ? 'body' : 'ex');
  useEffect(() => { if (route.query.get('tab') === 'body') setTab('body'); }, [route]);
  return (
    <Page title="Progrès">
      <Segmented value={tab} onChange={setTab} className="mb-6" options={[{ value: 'ex', label: 'Exercices' }, { value: 'body', label: 'Corps' }]} />
      {tab === 'ex' ? <Exercises /> : <Body />}
    </Page>
  );
}

function Exercises() {
  const d = useData();
  const ids = [...new Set(finishedWorkouts(d).flatMap(w => w.exercises.map(e => e.exerciseId)))];
  const rows = ids.map(id => ({ id, ex: exerciseById(id, d), hist: exerciseHistory(id, d) })).filter(r => r.ex && r.hist.length)
    .sort((a, b) => b.hist[b.hist.length - 1].date - a.hist[a.hist.length - 1].date);
  if (!rows.length) return <Card><Empty icon={<ChartLine size={30} />} title="Pas encore de données" text="Termine une séance pour suivre tes charges, tes records et tes distances." /></Card>;
  return (
    <Section title="Mes exercices" footer="1RM estimé : charge maximale théorique pour une répétition (formule d'Epley).">
      <List>
        {rows.map(({ id, ex, hist }) => {
          const last = hist[hist.length - 1];
          const best = ex!.kind === 'cardio' ? Math.max(...hist.map(h => h.km)) : Math.max(...hist.map(h => h.best1RM));
          return (
            <Row key={id} href={`#/exercise/${id}`} chevron title={ex!.name}
              subtitle={`${relDays(last.date)} · ${ex!.kind === 'cardio' ? `${fmtNumber(last.km, 1)} km` : last.bestSet}`}
              value={ex!.kind === 'cardio' ? `${fmtNumber(best, 1)} km` : `${fmtNumber(best, 1)} kg`} />
          );
        })}
      </List>
    </Section>
  );
}

export function ExerciseDetail({ id }: { id: string }) {
  const d = useData();
  const ex = exerciseById(id, d);
  const hist = exerciseHistory(id, d);
  const cardio = ex?.kind === 'cardio';
  const [metric, setMetric] = useState<'rm' | 'max' | 'vol'>('rm');
  if (!ex) return <Page title="Exercice" backLabel="Progrès"><Empty icon={<ChartLine size={30} />} title="Exercice introuvable" /></Page>;

  const pts = hist.map(h => ({ x: h.date, y: cardio ? h.km : metric === 'rm' ? h.best1RM : metric === 'max' ? h.maxWeight : h.volume }));
  const bestRM = hist.length ? hist.reduce((a, b) => (b.best1RM > a.best1RM ? b : a)) : null;
  const bestKm = hist.length ? hist.reduce((a, b) => (b.km > a.km ? b : a)) : null;
  const bestPace = cardio ? hist.filter(h => h.km && h.minutes).sort((a, b) => a.minutes / a.km - b.minutes / b.km)[0] : null;

  return (
    <Page eyebrow={ex.group} title={ex.name} backLabel="Progrès">
      {!hist.length ? <Card><Empty icon={<ChartLine size={30} />} title="Pas encore réalisé" text="Ajoute cet exercice à une séance pour voir ta progression." /></Card> : (
        <>
          <Card className="mb-8 p-5 anim-in">
            {!cardio && <Segmented value={metric} onChange={setMetric} className="mb-4" options={[{ value: 'rm', label: '1RM estimé' }, { value: 'max', label: 'Charge max' }, { value: 'vol', label: 'Volume' }]} />}
            <LineChart points={pts} unit={cardio ? ' km' : ' kg'} />
          </Card>
          <Section title="Records">
            <Card className="grid grid-cols-2 gap-4 p-5">
              {cardio ? (
                <>
                  <Stat label="Plus longue distance" value={fmtNumber(bestKm!.km, 1)} unit="km" />
                  <Stat label="Meilleure allure" value={bestPace ? pace(bestPace.minutes, bestPace.km)!.replace('/km', '') : '–'} unit={bestPace ? '/km' : undefined} />
                </>
              ) : (
                <>
                  <Stat label="1RM estimé" value={fmtNumber(bestRM!.best1RM, 1)} unit="kg" />
                  <Stat label="Meilleure série" value={bestRM!.bestSet.replace(' kg', '')} />
                  <Stat label="Charge max" value={fmtNumber(Math.max(...hist.map(h => h.maxWeight)), 1)} unit="kg" />
                  <Stat label="Séances" value={hist.length} />
                </>
              )}
            </Card>
          </Section>
          <Section title="Historique">
            <List>
              {[...hist].reverse().map(h => (
                <Row key={h.workoutId} href={`#/journal/${h.workoutId}`} chevron title={fmtDate(h.date, { day: 'numeric', month: 'long', year: 'numeric' })}
                  value={cardio ? `${fmtNumber(h.km, 1)} km · ${h.minutes} min` : h.bestSet} />
              ))}
            </List>
          </Section>
        </>
      )}
    </Page>
  );
}

const MEASURES: { key: keyof Omit<MeasureEntry, 'id' | 'date'>; label: string }[] = [
  { key: 'chest', label: 'Poitrine' }, { key: 'waist', label: 'Taille' }, { key: 'hips', label: 'Hanches' }, { key: 'arm', label: 'Bras' }, { key: 'thigh', label: 'Cuisse' },
];

function Body() {
  const d = useData();
  const [weighing, setWeighing] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const [kg, setKg] = useState<number | null>(null);
  const [m, setM] = useState<Record<string, number | null>>({});
  const last = d.weights[d.weights.length - 1];
  const first = d.weights[0];
  const lastM = d.measures[d.measures.length - 1];
  const firstM = d.measures[0];

  return (
    <>
      <Section title="Poids" action={<Button size="sm" variant="tinted" onClick={() => { setKg(last?.kg ?? null); setWeighing(true); }}><Plus size={15} /> Pesée</Button>}>
        <Card className="p-5">
          {last ? (
            <div className="mb-4 flex items-end justify-between">
              <Stat label={relDays(last.date)} value={fmtNumber(last.kg, 1)} unit="kg" />
              {first && first.id !== last.id && (
                <p className={cx('t-sub font-semibold tabular', last.kg - first.kg <= 0 ? 'text-green' : 'text-label-2')}>
                  {last.kg - first.kg >= 0 ? '+' : ''}{fmtNumber(last.kg - first.kg, 1)} kg depuis le {fmtDate(first.date, { day: 'numeric', month: 'short' })}
                </p>
              )}
            </div>
          ) : null}
          {d.weights.length ? <LineChart points={d.weights.map(w => ({ x: w.date, y: w.kg }))} unit=" kg" color="#5e6ad2" />
            : <Empty icon={<Scale size={28} />} title="Aucune pesée" text="Pèse-toi le matin, à jeun, pour des mesures comparables." />}
        </Card>
      </Section>

      <Section title="Mensurations" action={<Button size="sm" variant="tinted" onClick={() => { setM(lastM ? { chest: lastM.chest, waist: lastM.waist, hips: lastM.hips, arm: lastM.arm, thigh: lastM.thigh } : {}); setMeasuring(true); }}><Plus size={15} /> Mesurer</Button>}
        footer={lastM ? `Dernière mesure ${relDays(lastM.date).toLowerCase()}` : undefined}>
        {lastM ? (
          <List>
            {MEASURES.map(({ key, label }) => {
              const v = lastM[key], f = firstM?.[key];
              const delta = v != null && f != null && firstM.id !== lastM.id ? v - f : null;
              return <Row key={key} title={label} value={v != null ? `${fmtNumber(v, 1)} cm` : '–'} subtitle={delta !== null ? `${delta >= 0 ? '+' : ''}${fmtNumber(delta, 1)} cm depuis le début` : undefined} />;
            })}
          </List>
        ) : <Card><Empty icon={<Ruler size={28} />} title="Aucune mensuration" text="Tour de taille, bras, cuisses… pour suivre ce que la balance ne montre pas." /></Card>}
      </Section>

      {d.weights.length > 0 && (
        <Section title="Pesées">
          <List>
            {[...d.weights].reverse().slice(0, 12).map(w => (
              <Row key={w.id} title={`${fmtNumber(w.kg, 1)} kg`} subtitle={fmtDate(w.date, { weekday: 'short', day: 'numeric', month: 'long' })}>
                <button aria-label="Supprimer" onClick={async () => { if (await confirm({ title: 'Supprimer cette pesée ?', confirmLabel: 'Supprimer', destructive: true })) actions.deleteWeight(w.id); }} className="p-1 text-label-3"><Trash2 size={17} /></button>
              </Row>
            ))}
          </List>
        </Section>
      )}

      <Sheet open={weighing} onClose={() => setWeighing(false)} title="Nouvelle pesée" actionLabel="Ajouter" actionDisabled={!kg}
        action={() => { if (kg) { actions.addWeight(kg); setWeighing(false); } }}>
        <div className="py-6 text-center">
          <NumField value={kg} onChange={setKg} placeholder="70,0" className="!h-20 !text-[44px] font-semibold" />
          <p className="mt-2 t-sub text-label-2">kilogrammes</p>
        </div>
      </Sheet>

      <Sheet open={measuring} onClose={() => setMeasuring(false)} title="Mensurations" actionLabel="Ajouter"
        action={() => { actions.addMeasure({ date: Date.now(), chest: m.chest ?? null, waist: m.waist ?? null, hips: m.hips ?? null, arm: m.arm ?? null, thigh: m.thigh ?? null }); setMeasuring(false); }}>
        <div className="list overflow-hidden rounded-[14px] bg-surface">
          {MEASURES.map(({ key, label }) => (
            <div key={key} className="flex items-center pl-4">
              <div className="row-inner flex min-h-[52px] flex-1 items-center gap-3 pr-4">
                <span className="flex-1 t-body">{label}</span>
                <NumField value={m[key] ?? null} onChange={v => setM({ ...m, [key]: v })} placeholder="cm" className="!w-24" />
              </div>
            </div>
          ))}
        </div>
      </Sheet>
    </>
  );
}


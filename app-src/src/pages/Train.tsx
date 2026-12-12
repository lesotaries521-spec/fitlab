import { useEffect, useState } from 'react';
import { Play, Plus, Dumbbell, Footprints, Trash2, ChevronUp, ChevronDown, X } from 'lucide-react';
import { actions, activeWorkout, exerciseById, useData } from '../lib/store';
import { go, back } from '../lib/router';
import type { Template, WorkoutType } from '../lib/types';
import { relDays, uid } from '../lib/utils';
import { Button, Card, Empty, Page, Section, confirm, inputCls, toast, cx } from '../components/ui';
import { ExercisePicker, NumField } from '../components/shared';

export function Train() {
  const d = useData();
  const active = activeWorkout(d);
  const templates = [...d.templates].sort((a, b) => (b.lastUsed ?? b.createdAt) - (a.lastUsed ?? a.createdAt));

  async function start(t?: Template) {
    if (active && !(await confirm({ title: 'Une séance est déjà en cours', message: 'La reprendre ?', confirmLabel: 'Reprendre la séance' }))) return;
    if (!active) actions.startWorkout(t);
    go('/workout');
  }

  return (
    <Page title="Entraînement" trailing={<Button size="sm" variant="tinted" onClick={() => go('/template/new')}><Plus size={16} /> Séance</Button>}>
      <Section>
        <Button className="w-full" onClick={() => start()}><Play size={18} fill="currentColor" /> Séance libre</Button>
      </Section>

      <Section title="Mes séances" footer="Une séance enregistrée te sert de modèle : les charges de la dernière fois sont proposées automatiquement.">
        {templates.length ? (
          <div className="space-y-3">
            {templates.map(t => (
              <Card key={t.id} className="p-4">
                <div className="flex items-start gap-3">
                  <button className="min-w-0 flex-1 text-left" onClick={() => go(`/template/${t.id}`)}>
                    <p className="t-headline">{t.name}</p>
                    <p className="t-foot text-label-2">{t.type} · {t.lastUsed ? `Faite ${relDays(t.lastUsed).toLowerCase()}` : 'Jamais faite'}</p>
                    <p className="mt-2 line-clamp-2 t-sub text-label-2">{t.exercises.map(e => exerciseById(e.exerciseId, d)?.name).filter(Boolean).join(' · ') || 'Aucun exercice'}</p>
                  </button>
                  <button onClick={() => start(t)} aria-label={`Démarrer ${t.name}`} className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-white">
                    <Play size={18} fill="currentColor" className="ml-0.5" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card><Empty icon={<Dumbbell size={30} />} title="Aucune séance enregistrée" text="Crée ta première séance type." action={<Button size="md" onClick={() => go('/template/new')}>Créer une séance</Button>} /></Card>
        )}
      </Section>
    </Page>
  );
}

type TEx = Template['exercises'][number];

export function TemplateEditor({ id }: { id: string }) {
  const d = useData();
  const existing = d.templates.find(t => t.id === id);
  const [name, setName] = useState('');
  const [items, setItems] = useState<TEx[]>([]);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    setName(existing?.name ?? '');
    setItems(existing?.exercises ?? []);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const type: WorkoutType = (() => {
    const kinds = new Set(items.map(i => exerciseById(i.exerciseId, d)?.kind));
    return kinds.size > 1 ? 'Mixte' : kinds.has('cardio') ? 'Cardio' : 'Musculation';
  })();

  function save() {
    if (!name.trim()) return toast('Donne un nom à ta séance', 'error');
    actions.saveTemplate({ id: existing?.id ?? uid(), name: name.trim(), type, exercises: items, createdAt: existing?.createdAt ?? Date.now(), lastUsed: existing?.lastUsed ?? null });
    toast('Séance enregistrée');
    back('/train');
  }
  async function remove() {
    if (existing && await confirm({ title: `Supprimer « ${existing.name} » ?`, message: "L'historique de tes séances est conservé.", confirmLabel: 'Supprimer la séance', destructive: true })) {
      actions.deleteTemplate(existing.id); go('/train');
    }
  }
  const set = (i: number, p: Partial<TEx>) => setItems(items.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const move = (i: number, dir: -1 | 1) => { const n = [...items]; const j = i + dir; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setItems(n); };

  return (
    <Page title={existing ? 'Modifier' : 'Nouvelle séance'} backLabel="Entraînement"
      trailing={<Button size="sm" onClick={save} disabled={!name.trim()}>Enregistrer</Button>}>
      <Section>
        <input className={cx(inputCls, '!bg-surface t-headline')} value={name} onChange={e => setName(e.target.value)} placeholder="Nom (ex. Push, Jambes, 10 km…)" autoFocus={!existing} />
        <p className="mt-2 px-1 t-foot text-label-2">Type : {type}</p>
      </Section>

      <Section title="Exercices">
        <div className="space-y-3">
          {items.map((it, i) => {
            const ex = exerciseById(it.exerciseId, d);
            const cardio = ex?.kind === 'cardio';
            return (
              <Card key={i} className="p-4">
                <div className="mb-3 flex items-center gap-2">
                  {cardio ? <Footprints size={17} className="text-label-2" /> : <Dumbbell size={17} className="text-label-2" />}
                  <p className="min-w-0 flex-1 truncate t-headline">{ex?.name ?? 'Exercice'}</p>
                  <button onClick={() => move(i, -1)} aria-label="Monter" className="p-1 text-label-3"><ChevronUp size={20} /></button>
                  <button onClick={() => move(i, 1)} aria-label="Descendre" className="p-1 text-label-3"><ChevronDown size={20} /></button>
                  <button onClick={() => setItems(items.filter((_, j) => j !== i))} aria-label="Retirer" className="p-1 text-label-3"><X size={20} /></button>
                </div>
                {cardio ? (
                  <div className="grid grid-cols-2 gap-3">
                    <label className="t-foot text-label-2">Durée (min)<NumField value={it.minutes} onChange={v => set(i, { minutes: v })} placeholder="30" className="mt-1" /></label>
                    <label className="t-foot text-label-2">Distance (km)<NumField value={it.km} onChange={v => set(i, { km: v })} placeholder="5" className="mt-1" /></label>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3">
                    <label className="t-foot text-label-2">Séries<NumField value={it.sets} onChange={v => set(i, { sets: Math.max(1, Math.min(12, Math.round(v ?? 1))) })} className="mt-1" /></label>
                    <label className="t-foot text-label-2">Reps<NumField value={it.reps} onChange={v => set(i, { reps: v })} placeholder="10" className="mt-1" /></label>
                    <label className="t-foot text-label-2">Charge (kg)<NumField value={it.weight} onChange={v => set(i, { weight: v })} placeholder="auto" className="mt-1" /></label>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
        <Button variant="tinted" size="md" className="mt-3 w-full" onClick={() => setPicking(true)}><Plus size={18} /> Ajouter un exercice</Button>
        {!items.length && <p className="mt-3 px-1 t-foot text-label-2">Laisse la charge vide : Fit Lab reprendra celle de ta dernière séance.</p>}
      </Section>

      {existing && <Button variant="destructive" className="w-full" onClick={remove}><Trash2 size={18} /> Supprimer la séance</Button>}

      <ExercisePicker open={picking} onClose={() => setPicking(false)}
        onPick={e => setItems([...items, { exerciseId: e.id, sets: e.kind === 'cardio' ? 0 : 3, reps: e.kind === 'cardio' ? null : 10, weight: null, minutes: e.kind === 'cardio' ? 30 : null, km: null }])} />
    </Page>
  );
}


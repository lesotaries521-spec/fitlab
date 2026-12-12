import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Flag, Utensils, Flame, Plus, Search, Trash2, LoaderCircle, WifiOff, Minus, Pencil } from 'lucide-react';
import { actions, dayFoods, getData, macroGoals, recentFoods, totals, useData } from '../lib/store';
import { FOODS, MEALS, averageNutri, defaultMeal, searchOpenFoodFacts, type Food } from '../lib/foods';
import type { FoodEntry, Meal } from '../lib/types';
import { DAY, dayKey, fmtNumber, haptic, keyToTime, startOfDay } from '../lib/utils';
import type { Route } from '../lib/router';
import { Button, Card, Chip, Page, Section, Segmented, Sheet, confirm, cx, inputCls, toast } from '../components/ui';
import { ArcGauge, NumField, NutriBadge } from '../components/shared';

export const MACROS = [
  { key: 'protein', label: 'Protéines', color: '#4aa8ff' },
  { key: 'carbs', label: 'Glucides', color: '#f5c84b' },
  { key: 'fat', label: 'Lipides', color: '#ff9a7a' },
] as const;

export const stepKcal = (steps: number) => Math.round(steps * 0.04);

function dayLabel(k: string) {
  const diff = Math.round((startOfDay() - keyToTime(k)) / DAY);
  if (diff === 0) return "Aujourd'hui";
  if (diff === 1) return 'Hier';
  return new Date(keyToTime(k)).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function MacroBars({ t, goal, dark }: { t: { protein: number; carbs: number; fat: number }; goal: number; dark?: boolean }) {
  const g = macroGoals(goal);
  return (
    <div className="grid grid-cols-3 gap-4">
      {MACROS.map(m => {
        const v = t[m.key], max = g[m.key], left = Math.round(max - v);
        return (
          <div key={m.key}>
            <p className={cx('t-sub font-semibold', dark && 'text-white')}>{m.label}</p>
            <div className={cx('my-1.5 h-[5px] overflow-hidden rounded-full', dark ? 'bg-white/15' : 'bg-fill')}>
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, (v / max) * 100)}%`, background: m.color }} />
            </div>
            <p className={cx('t-foot tabular', dark ? 'text-white/60' : 'text-label-2')}>{left >= 0 ? `${left} g restants` : `+${-left} g`}</p>
          </div>
        );
      })}
    </div>
  );
}

export function Nutrition({ route }: { route: Route }) {
  const d = useData();
  const [day, setDay] = useState(dayKey());
  const [adding, setAdding] = useState<Meal | null>(null);
  const [openMeal, setOpenMeal] = useState<Meal | null>(null);
  useEffect(() => { if (route.query.get('add')) { setAdding(defaultMeal()); } }, [route]);

  const items = dayFoods(day, d);
  const t = totals(items);
  const goal = d.settings.calorieGoal;
  const left = goal - t.kcal;
  const steps = d.steps[day] ?? 0;
  const nutri = averageNutri(items);
  const isToday = day === dayKey();

  const shift = (n: number) => setDay(dayKey(keyToTime(day) + n * DAY + 3600_000 * 3));

  const [goalSheet, setGoalSheet] = useState(false);
  const [goalDraft, setGoalDraft] = useState<number | null>(goal);
  const editGoal = () => { setGoalDraft(goal); setGoalSheet(true); };

  return (
    <Page title="Nutrition">
      <div className="mb-4 flex items-center justify-between anim-in">
        <button onClick={() => shift(-1)} aria-label="Jour précédent" className="press grid h-9 w-9 place-items-center rounded-full bg-fill"><ChevronLeft size={19} /></button>
        <span className="t-headline first-letter:uppercase">{dayLabel(day)}</span>
        <button onClick={() => shift(1)} disabled={isToday} aria-label="Jour suivant" className="press grid h-9 w-9 place-items-center rounded-full bg-fill disabled:opacity-30"><ChevronRight size={19} /></button>
      </div>

      {/* Calories */}
      <div className="mb-4 overflow-hidden rounded-[24px] p-5 text-white anim-in" style={{ background: 'radial-gradient(120% 90% at 50% 0%, #4a2414 0%, #24130c 55%, #150c08 100%)' }}>
        <p className="t-headline">Calories</p>
        <ArcGauge value={t.kcal} max={goal} color={left < 0 ? '#ff5a3c' : '#ff7a3d'}>
          <span className="text-[44px] leading-none font-bold tracking-tight tabular">{fmtNumber(Math.abs(left))}</span>
          <span className="mt-1 t-foot text-white/70">{left >= 0 ? 'restantes' : 'en trop'}</span>
        </ArcGauge>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button onClick={editGoal} className="flex items-center gap-2 text-left">
            <Flag size={20} className="text-[#ff7a3d]" />
            <span><span className="block t-cap text-white/60">Objectif</span><span className="block t-headline tabular">{fmtNumber(goal)}</span></span>
          </button>
          <div className="flex items-center gap-2">
            <Utensils size={20} className="text-[#ff7a3d]" />
            <span><span className="block t-cap text-white/60">Mangé</span><span className="block t-headline tabular">{fmtNumber(Math.round(t.kcal))}</span></span>
          </div>
          <a href="#/steps" className="flex items-center gap-2">
            <Flame size={20} className="text-[#ff7a3d]" />
            <span><span className="block t-cap text-white/60">Activité ≈</span><span className="block t-headline tabular">{fmtNumber(stepKcal(steps))}</span></span>
          </a>
        </div>
      </div>

      {/* Macros + Nutri-Score */}
      <Card className="mb-8 p-5 anim-in">
        <div className="mb-4 flex items-center justify-between">
          <p className="t-headline">Tes macros</p>
          <div className="flex items-center gap-2"><span className="t-foot text-label-2">Moyenne</span><NutriBadge grade={nutri} size="lg" label={false} /></div>
        </div>
        <MacroBars t={t} goal={goal} />
      </Card>

      {/* Repas */}
      <Section title="Repas du jour">
        <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
          {MEALS.map(m => {
            const list = items.filter(f => f.meal === m.value);
            const mt = totals(list);
            return (
              <button key={m.value} onClick={() => (list.length ? setOpenMeal(m.value) : setAdding(m.value))}
                className="press flex h-[210px] w-44 shrink-0 flex-col rounded-[20px] bg-surface p-4 text-left">
                <div className="flex items-start justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-fill text-[22px]">{m.emoji}</span>
                  <NutriBadge grade={averageNutri(list)} />
                </div>
                <p className="mt-3 t-title">{m.label}</p>
                <div className="mt-1 min-h-0 flex-1 overflow-hidden t-sub text-label-2">
                  {list.length ? (
                    <>
                      {list.slice(0, 3).map(f => <p key={f.id} className="truncate">{f.name}</p>)}
                      {list.length > 3 && <p>+{list.length - 3} autre{list.length > 4 ? 's' : ''}</p>}
                    </>
                  ) : <p className="text-label-3">Rien pour l'instant</p>}
                </div>
                <p className="tabular">{list.length ? <><span className="t-headline">{fmtNumber(Math.round(mt.kcal))}</span> <span className="t-foot text-label-2">kcal</span></> : <span className="flex items-center gap-1 t-sub font-semibold text-accent"><Plus size={16} /> Ajouter</span>}</p>
              </button>
            );
          })}
          <button onClick={() => setAdding(defaultMeal())} className="press flex h-[210px] w-44 shrink-0 flex-col items-center justify-center gap-3 rounded-[20px] border-[1.5px] border-dashed border-separator text-label-2">
            <Plus size={30} strokeWidth={1.6} />
            <span className="t-headline text-label">Ajouter un aliment</span>
          </button>
        </div>
      </Section>

      {items.length > 0 && (
        <Section title="Détail du jour" footer="Nutri-Score moyen pondéré par les calories. Valeurs des aliments courants : moyennes indicatives. Produits : Open Food Facts.">
          <Card className="p-4">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div><p className="t-cap text-label-2">kcal</p><p className="t-headline tabular">{fmtNumber(Math.round(t.kcal))}</p></div>
              {MACROS.map(m => <div key={m.key}><p className="t-cap text-label-2">{m.label}</p><p className="t-headline tabular">{fmtNumber(t[m.key], 0)} g</p></div>)}
            </div>
          </Card>
        </Section>
      )}

      <Sheet open={goalSheet} onClose={() => setGoalSheet(false)} title="Objectif" actionLabel="OK" actionDisabled={!goalDraft || goalDraft < 800 || goalDraft > 8000}
        action={() => { if (goalDraft) actions.setSettings({ calorieGoal: Math.round(goalDraft) }); setGoalSheet(false); }}>
        <div className="py-6 text-center">
          <NumField value={goalDraft} onChange={setGoalDraft} className="!h-20 !text-[44px] font-semibold" autoFocus />
          <p className="mt-2 t-sub text-label-2">kcal par jour</p>
        </div>
      </Sheet>
      <MealSheet meal={openMeal} day={day} onClose={() => setOpenMeal(null)} onAdd={m => { setOpenMeal(null); setAdding(m); }} />
      <AddFoodSheet meal={adding} day={day} onClose={() => setAdding(null)} />
    </Page>
  );
}

function MealSheet({ meal, day, onClose, onAdd }: { meal: Meal | null; day: string; onClose: () => void; onAdd: (m: Meal) => void }) {
  const d = useData();
  const info = MEALS.find(m => m.value === meal);
  const list = meal ? dayFoods(day, d).filter(f => f.meal === meal) : [];
  const t = totals(list);
  return (
    <Sheet open={!!meal} onClose={onClose} title={info?.label ?? ''}>
      <Card className="mb-4 flex items-center justify-between p-4">
        <div><p className="t-foot text-label-2">Total</p><p className="t-title tabular">{fmtNumber(Math.round(t.kcal))} kcal</p>
          <p className="t-foot text-label-2 tabular">P {fmtNumber(t.protein)} g · G {fmtNumber(t.carbs)} g · L {fmtNumber(t.fat)} g</p></div>
        <NutriBadge grade={averageNutri(list)} size="lg" />
      </Card>
      <div className="list overflow-hidden rounded-[14px] bg-surface">
        {list.map(f => <FoodRow key={f.id} f={f} />)}
      </div>
      {meal && <Button variant="tinted" size="md" className="mt-4 w-full" onClick={() => onAdd(meal)}><Plus size={18} /> Ajouter un aliment</Button>}
    </Sheet>
  );
}

function FoodRow({ f }: { f: FoodEntry }) {
  return (
    <div className="flex items-center pl-4">
      <div className="row-inner flex min-h-[56px] flex-1 items-center gap-3 py-2 pr-3">
        <div className="min-w-0 flex-1">
          <p className="truncate t-body">{f.name}</p>
          <p className="t-foot text-label-2 tabular">{f.qty} · {fmtNumber(Math.round(f.kcal))} kcal</p>
        </div>
        <NutriBadge grade={f.nutriscore} />
        <button aria-label="Supprimer" onClick={async () => { if (await confirm({ title: `Supprimer « ${f.name} » ?`, confirmLabel: 'Supprimer', destructive: true })) actions.deleteFood(f.id); }} className="p-1.5 text-label-3"><Trash2 size={17} /></button>
      </div>
    </div>
  );
}

/* ---------- Ajout d'un aliment ---------- */
function AddFoodSheet({ meal, day, onClose }: { meal: Meal | null; day: string; onClose: () => void }) {
  const [m, setM] = useState<Meal>('breakfast');
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<Food | null>(null);
  const [custom, setCustom] = useState(false);
  const [remote, setRemote] = useState<Food[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => { if (meal) { setM(meal); setQ(''); setPicked(null); setCustom(false); setRemote([]); setStatus('idle'); } }, [meal]);

  // Recherche en ligne (Open Food Facts), avec un délai pour ne pas chercher à chaque lettre
  useEffect(() => {
    const term = q.trim();
    ctrl.current?.abort();
    if (term.length < 3) { setRemote([]); setStatus('idle'); return; }
    const c = new AbortController(); ctrl.current = c;
    const timer = setTimeout(async () => {
      setStatus('loading');
      try { const r = await searchOpenFoodFacts(term, c.signal); if (!c.signal.aborted) { setRemote(r); setStatus('idle'); } }
      catch (e) { if ((e as Error).name !== 'AbortError') setStatus('error'); }
    }, 700);
    return () => { clearTimeout(timer); c.abort(); };
  }, [q]);

  const recents: Food[] = useMemo(() => recentFoods(getData()).map(f => ({ name: f.name, per: 'portion' as const, portion: f.qty, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, nutriscore: f.nutriscore })), [meal]); // eslint-disable-line react-hooks/exhaustive-deps
  const term = q.trim().toLowerCase();
  const local = (list: Food[]) => list.filter(f => !term || f.name.toLowerCase().includes(term));

  return (
    <Sheet open={!!meal} onClose={onClose} title={custom ? 'Saisie libre' : picked ? 'Quantité' : 'Ajouter un aliment'} full>
      <Segmented value={m} onChange={setM} className="mb-4" options={MEALS.map(x => ({ value: x.value, label: x.label }))} />
      {custom ? <CustomForm onSave={f => { actions.addFood({ ...f, day, meal: m }); haptic(10); toast('Aliment ajouté'); onClose(); }} />
        : picked ? <QuantityStep food={picked} onBack={() => setPicked(null)} onAdd={e => { actions.addFood({ ...e, day, meal: m }); haptic(10); toast('Aliment ajouté'); onClose(); }} />
        : (
          <>
            <div className="relative mb-4">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-label-2" />
              <input className={cx(inputCls, '!pl-9')} placeholder="Rechercher un aliment ou un produit" value={q} onChange={e => setQ(e.target.value)} autoFocus enterKeyHint="search" />
            </div>
            {!term && recents.length > 0 && <FoodList title="Récents" foods={recents} onPick={setPicked} />}
            <FoodList title={term ? 'Aliments courants' : 'Aliments courants'} foods={local(FOODS)} onPick={setPicked} empty={term ? undefined : ''} />
            {term && local(recents).length > 0 && <FoodList title="Récents" foods={local(recents)} onPick={setPicked} />}
            {term.length >= 3 && (
              <>
                <p className="mb-2 mt-5 flex items-center gap-2 px-1 t-foot font-semibold uppercase tracking-wide text-label-2">
                  Produits · Open Food Facts {status === 'loading' && <LoaderCircle size={14} className="animate-spin" />}
                </p>
                {status === 'error' ? (
                  <Card className="flex items-center gap-3 p-4 t-sub text-label-2"><WifiOff size={18} /> Recherche en ligne indisponible. Vérifie ta connexion.</Card>
                ) : remote.length ? <FoodList foods={remote} onPick={setPicked} />
                  : status === 'idle' && <p className="px-1 t-sub text-label-3">Aucun produit trouvé.</p>}
              </>
            )}
            {term.length > 0 && term.length < 3 && <p className="mt-3 px-1 t-foot text-label-2">Encore une lettre pour chercher parmi tous les produits.</p>}
            <Button variant="gray" size="md" className="mt-5 w-full" onClick={() => setCustom(true)}><Pencil size={16} /> Saisie libre</Button>
          </>
        )}
    </Sheet>
  );
}

function FoodList({ title, foods, onPick, empty }: { title?: string; foods: Food[]; onPick: (f: Food) => void; empty?: string }) {
  if (!foods.length) return empty === undefined ? null : null;
  return (
    <div className="mb-4">
      {title && <p className="mb-2 px-1 t-foot font-semibold uppercase tracking-wide text-label-2">{title}</p>}
      <div className="list overflow-hidden rounded-[14px] bg-surface">
        {foods.slice(0, 30).map((f, i) => (
          <button key={`${f.name}-${f.code ?? i}`} onClick={() => onPick(f)} className="flex w-full items-center pl-4 text-left active:bg-fill">
            <span className="row-inner flex min-h-[54px] flex-1 items-center gap-3 py-2 pr-4">
              <span className="min-w-0 flex-1">
                <span className="block truncate t-body">{f.name}</span>
                <span className="block truncate t-foot text-label-2">
                  {f.brand ? `${f.brand} · ` : ''}{f.per === 'g' ? `${fmtNumber(f.kcal)} kcal / 100 g` : `${f.portion} · ${fmtNumber(Math.round(f.kcal))} kcal`}
                </span>
              </span>
              <NutriBadge grade={f.nutriscore} />
              <Plus size={19} className="shrink-0 text-accent" />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function QuantityStep({ food, onBack, onAdd }: { food: Food; onBack: () => void; onAdd: (e: Omit<FoodEntry, 'id' | 'createdAt' | 'day' | 'meal'>) => void }) {
  const [grams, setGrams] = useState<number | null>(food.grams ?? 100);
  const [n, setN] = useState(1);
  const factor = food.per === 'g' ? (grams ?? 0) / 100 : n;
  const v = { kcal: food.kcal * factor, protein: food.protein * factor, carbs: food.carbs * factor, fat: food.fat * factor };
  const qty = food.per === 'g' ? `${fmtNumber(grams ?? 0)} g` : n === 1 ? (food.portion ?? '1 portion') : `${String(n).replace('.', ',')} × ${food.portion ?? 'portion'}`;

  return (
    <div className="anim-in">
      <button onClick={onBack} className="mb-3 flex items-center t-body text-accent"><ChevronLeft size={22} /> Retour</button>
      <Card className="mb-4 p-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="t-title">{food.name}</p>
            {food.brand && <p className="t-sub text-label-2">{food.brand}</p>}
          </div>
          <NutriBadge grade={food.nutriscore} size="lg" />
        </div>
        <div className="mt-5">
          {food.per === 'g' ? (
            <>
              <div className="flex items-center gap-3">
                <NumField value={grams} onChange={setGrams} className="!h-14 !text-[28px] font-semibold" autoFocus />
                <span className="t-headline text-label-2">g</span>
              </div>
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
                {[...new Set([food.grams ?? 100, 50, 100, 150, 200, 250])].map(x => <Chip key={x} active={grams === x} onClick={() => setGrams(x)}>{x} g</Chip>)}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between">
              <button onClick={() => setN(Math.max(0.5, n - 0.5))} aria-label="Moins" className="press grid h-12 w-12 place-items-center rounded-full bg-fill"><Minus size={20} /></button>
              <div className="text-center"><p className="text-[32px] font-semibold tabular">{String(n).replace('.', ',')}</p><p className="t-foot text-label-2">{food.portion}</p></div>
              <button onClick={() => setN(n + 0.5)} aria-label="Plus" className="press grid h-12 w-12 place-items-center rounded-full bg-fill"><Plus size={20} /></button>
            </div>
          )}
        </div>
      </Card>
      <Card className="mb-5 grid grid-cols-4 gap-2 p-4 text-center">
        <div><p className="t-cap text-label-2">kcal</p><p className="t-headline tabular">{fmtNumber(Math.round(v.kcal))}</p></div>
        {MACROS.map(m => <div key={m.key}><p className="t-cap text-label-2">{m.label}</p><p className="t-headline tabular">{fmtNumber(v[m.key], 1)} g</p></div>)}
      </Card>
      <Button className="w-full" disabled={!factor} onClick={() => onAdd({ name: food.brand ? `${food.name} (${food.brand})` : food.name, qty, ...v, nutriscore: food.nutriscore ?? null })}>
        <Plus size={18} /> Ajouter · {fmtNumber(Math.round(v.kcal))} kcal
      </Button>
    </div>
  );
}

function CustomForm({ onSave }: { onSave: (f: Omit<FoodEntry, 'id' | 'createdAt' | 'day' | 'meal'>) => void }) {
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState<number | null>(null);
  const [p, setP] = useState<number | null>(null);
  const [c, setC] = useState<number | null>(null);
  const [f, setF] = useState<number | null>(null);
  return (
    <div className="space-y-3 anim-in">
      <input className={inputCls} placeholder="Nom (ex. Plat du restaurant)" value={name} onChange={e => setName(e.target.value)} autoFocus />
      <div className="grid grid-cols-2 gap-3">
        {([['Calories (kcal)', kcal, setKcal], ['Protéines (g)', p, setP], ['Glucides (g)', c, setC], ['Lipides (g)', f, setF]] as const).map(([l, v, set]) => (
          <label key={l} className="t-foot text-label-2">{l}<NumField value={v} onChange={set} className="mt-1 !h-11" /></label>
        ))}
      </div>
      <Button className="w-full" disabled={!name.trim() || !kcal} onClick={() => onSave({ name: name.trim(), qty: '1 portion', kcal: kcal ?? 0, protein: p ?? 0, carbs: c ?? 0, fat: f ?? 0, nutriscore: null })}>
        <Plus size={18} /> Ajouter
      </Button>
    </div>
  );
}

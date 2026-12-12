import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ArrowLeftRight, Heart, Images, Share, Trash2, X, Lock, ChevronLeft } from 'lucide-react';
import { actions, useData } from '../lib/store';
import { back, go, type Route } from '../lib/router';
import { downloadPhoto } from '../lib/photos';
import type { Angle, PhotoMeta } from '../lib/types';
import { DAY, fmtDate, fmtDateLong, fmtMonth, relDays } from '../lib/utils';
import { Button, Card, Chip, Empty, IconButton, Page, Section, Segmented, confirm, cx, toast } from '../components/ui';
import { ANGLES, AddPhotoSheet, LockGate, PhotoImg, angleLabel } from '../components/shared';

type View = 'chrono' | 'month' | 'program' | 'type' | 'fav';

export function Photos({ route }: { route: Route }) {
  const [tab, setTab] = useState<'gallery' | 'body'>('gallery');
  const [adding, setAdding] = useState(false);
  const [addKind, setAddKind] = useState<'session' | 'body'>('session');
  useEffect(() => {
    const a = route.query.get('add');
    if (a) { setAddKind(a === 'body' ? 'body' : 'session'); setAdding(true); go('/photos'); }
  }, [route]);

  return (
    <LockGate>
      <Page title="Photos" trailing={<IconButton label="Comparer mon évolution" onClick={() => go('/compare')}><ArrowLeftRight size={17} /></IconButton>}>
        <Segmented value={tab} onChange={setTab} className="mb-5" options={[{ value: 'gallery', label: 'Galerie' }, { value: 'body', label: 'Transformation' }]} />
        {tab === 'gallery' ? <Gallery onAdd={() => { setAddKind('session'); setAdding(true); }} /> : <Transformation onAdd={() => { setAddKind('body'); setAdding(true); }} />}
        <p className="mt-6 flex items-center justify-center gap-1.5 t-foot text-label-2"><Lock size={13} /> Privé · stocké uniquement sur cet appareil</p>
        <div className="h-16" />
      </Page>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-30 flex justify-center">
        <Button className="pointer-events-auto shadow-[0_10px_30px_rgba(238,81,48,.35)]" onClick={() => setAdding(true)}><Camera size={18} /> Ajouter une photo</Button>
      </div>
      <AddPhotoSheet open={adding} onClose={() => setAdding(false)} defaultKind={addKind} />
    </LockGate>
  );
}

function Grid({ photos }: { photos: PhotoMeta[] }) {
  return (
    <div className="grid grid-cols-3 gap-[2px] overflow-hidden rounded-[14px]">
      {photos.map(p => (
        <a key={p.id} href={`#/photo/${p.id}`} className="relative block">
          <PhotoImg id={p.id} className="aspect-square w-full" />
          {p.favorite && <Heart size={14} className="absolute right-1.5 bottom-1.5 fill-white text-white drop-shadow" />}
        </a>
      ))}
    </div>
  );
}

function Gallery({ onAdd }: { onAdd: () => void }) {
  const d = useData();
  const [view, setView] = useState<View>('chrono');
  const photos = useMemo(() => [...d.photos].sort((a, b) => b.takenAt - a.takenAt), [d.photos]);
  const wName = (p: PhotoMeta) => d.workouts.find(w => w.id === p.workoutId);

  const groups: [string, PhotoMeta[]][] = useMemo(() => {
    const by = (key: (p: PhotoMeta) => string, list = photos) => Object.entries(list.reduce<Record<string, PhotoMeta[]>>((a, p) => { (a[key(p)] ??= []).push(p); return a; }, {}));
    switch (view) {
      case 'month': return by(p => fmtMonth(p.takenAt));
      case 'program': return by(p => (p.kind === 'body' ? 'Transformation' : wName(p)?.name ?? 'Sans séance'));
      case 'type': return by(p => (p.kind === 'body' ? `Transformation · ${angleLabel(p.angle)}` : wName(p)?.type ?? 'Séance'));
      case 'fav': {
        const favWorkouts = new Set(d.workouts.filter(w => w.favorite).map(w => w.id));
        return [['Photos favorites', photos.filter(p => p.favorite)], ...by(p => `Album · ${wName(p)?.name ?? ''}`, photos.filter(p => p.workoutId && favWorkouts.has(p.workoutId)))].filter(([, l]) => (l as PhotoMeta[]).length) as [string, PhotoMeta[]][];
      }
      default: return [['', photos]];
    }
  }, [view, photos, d.workouts]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!photos.length) {
    return <Card><Empty icon={<Images size={32} />} title="Aucune photo" text="Photographie tes séances et ton évolution. Elles restent privées, sur ton téléphone." action={<Button size="md" variant="tinted" onClick={onAdd}><Camera size={17} /> Ajouter une photo</Button>} /></Card>;
  }
  return (
    <>
      <div className="no-scrollbar -mx-5 mb-5 flex gap-2 overflow-x-auto px-5">
        {([['chrono', 'Tout'], ['month', 'Par mois'], ['program', 'Par séance'], ['type', 'Par type'], ['fav', 'Favoris']] as [View, string][]).map(([v, l]) => (
          <Chip key={v} active={view === v} onClick={() => setView(v)}>{l}</Chip>
        ))}
      </div>
      {groups.length ? groups.map(([title, list]) => (
        <section key={title || 'all'} className="mb-6 anim-in">
          {title && <p className="mb-2 px-1 t-headline">{title} <span className="font-normal text-label-2">{list.length}</span></p>}
          <Grid photos={list} />
        </section>
      )) : <Card><Empty icon={<Heart size={28} />} title="Aucun favori" text="Touche ♥ sur une photo ou un album de séance." /></Card>}
    </>
  );
}

function closestTo(list: PhotoMeta[], t: number) {
  return list.reduce<PhotoMeta | null>((best, p) => (!best || Math.abs(p.takenAt - t) < Math.abs(best.takenAt - t) ? p : best), null);
}

function Transformation({ onAdd }: { onAdd: () => void }) {
  const d = useData();
  const [angle, setAngle] = useState<Angle>('face');
  const body = d.photos.filter(p => p.kind === 'body').sort((a, b) => a.takenAt - b.takenAt);
  const list = body.filter(p => p.angle === angle);
  const start = d.settings.trackingStart;

  if (!body.length) {
    return <Card><Empty icon={<Camera size={32} />} title="Commence ton suivi" text="Prends une photo de face, de profil et de dos. Refais-les tous les 30 jours pour comparer." action={<Button size="md" variant="tinted" onClick={onAdd}><Camera size={17} /> Première photo</Button>} /></Card>;
  }

  const days = start ? Math.floor((Date.now() - start) / DAY) : 0;
  const milestones = [0, 30, 60, 90].map(n => {
    const target = (list[0]?.takenAt ?? Date.now()) + n * DAY;
    const p = n === 0 ? list[0] : (target <= Date.now() + DAY ? closestTo(list.filter(x => Math.abs(x.takenAt - target) < 12 * DAY), target) : null);
    return { n, p, target };
  });

  return (
    <>
      <Card className="mb-6 p-5 anim-in">
        <p className="t-foot text-label-2">Suivi commencé le {fmtDate(start ?? Date.now(), { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <p className="t-title">Jour {days}</p>
        <p className="t-sub text-label-2">{body.length} photo{body.length > 1 ? 's' : ''} de transformation</p>
        <Button size="md" className="mt-4 w-full" onClick={() => go('/compare')} disabled={body.length < 2}><ArrowLeftRight size={17} /> Comparer mon évolution</Button>
      </Card>

      <Segmented value={angle} onChange={setAngle} options={ANGLES} className="mb-5" />

      <Section title="Étapes">
        <div className="grid grid-cols-4 gap-2">
          {milestones.map(({ n, p, target }) => (
            <div key={n} className="text-center">
              {p ? <a href={`#/photo/${p.id}`}><PhotoImg id={p.id} className="aspect-[3/4] w-full rounded-[10px]" /></a>
                : <div className="grid aspect-[3/4] w-full place-items-center rounded-[10px] bg-fill t-cap text-label-3">{target > Date.now() ? fmtDate(target, { day: 'numeric', month: 'short' }) : '—'}</div>}
              <p className="mt-1.5 t-foot font-semibold">{n === 0 ? 'Début' : `J+${n}`}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title={`Toutes · ${angleLabel(angle)}`}>
        {list.length ? <Grid photos={[...list].reverse()} /> : <Card className="p-4 t-sub text-label-2">Aucune photo pour cet angle.</Card>}
      </Section>
    </>
  );
}

/* ---------- Visionneuse ---------- */
export function PhotoViewer({ id }: { id: string }) {
  const d = useData();
  const p = d.photos.find(x => x.id === id);
  const [chrome, setChrome] = useState(true);
  const w = p?.workoutId ? d.workouts.find(x => x.id === p.workoutId) : null;

  if (!p) return <LockGate><Page title="Photo" backLabel="Photos"><Empty icon={<Images size={30} />} title="Photo introuvable" /></Page></LockGate>;

  async function remove() {
    if (await confirm({ title: 'Supprimer définitivement cette photo ?', message: 'Elle sera effacée de cet appareil. Action irréversible.', confirmLabel: 'Supprimer la photo', destructive: true })) {
      await actions.deletePhoto(p!.id); toast('Photo supprimée'); back('/photos');
    }
  }
  async function save() {
    try { await downloadPhoto(p!.id, `fitlab-${new Date(p!.takenAt).toISOString().slice(0, 10)}`); }
    catch (e) { if ((e as Error).name !== 'AbortError') toast("Impossible d'enregistrer la photo", 'error'); }
  }

  return (
    <LockGate>
      <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
        <div className={cx('flex items-center justify-between px-3 pt-[calc(env(safe-area-inset-top)+8px)] pb-2 transition-opacity', !chrome && 'opacity-0')}>
          <button onClick={() => back('/photos')} className="flex items-center t-body"><ChevronLeft size={26} /> Retour</button>
          <div className="text-center">
            <p className="t-sub font-semibold">{fmtDateLong(p.takenAt)}</p>
            <p className="t-cap text-white/60">{p.kind === 'body' ? angleLabel(p.angle) : w?.name ?? 'Séance'}</p>
          </div>
          <span className="w-16" />
        </div>
        <button className="flex min-h-0 flex-1 items-center justify-center" onClick={() => setChrome(c => !c)} aria-label="Afficher ou masquer les commandes">
          <PhotoImg id={p.id} size="full" className="max-h-full max-w-full !object-contain" />
        </button>
        <div className={cx('px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] transition-opacity', !chrome && 'opacity-0')}>
          <input defaultValue={p.caption} key={p.id} placeholder="Ajouter une note" onBlur={e => actions.updatePhoto(p.id, { caption: e.target.value.trim() })}
            className="mb-3 w-full bg-transparent text-center t-sub text-white outline-none placeholder:text-white/40" />
          {w && <a href={`#/journal/${w.id}`} className="mb-3 block text-center t-foot text-white/70 underline-offset-2">Voir l'album de la séance · {relDays(w.start)}</a>}
          <div className="flex items-center justify-around">
            <button onClick={save} aria-label="Enregistrer ou partager" className="p-3"><Share size={24} /></button>
            <button onClick={() => actions.updatePhoto(p.id, { favorite: !p.favorite })} aria-label="Favori" className="p-3">
              <Heart size={24} className={cx(p.favorite && 'fill-white anim-pop')} />
            </button>
            <button onClick={remove} aria-label="Supprimer" className="p-3"><Trash2 size={24} /></button>
          </div>
        </div>
      </div>
    </LockGate>
  );
}

/* ---------- Comparaison avant / après ---------- */
export function Compare() {
  const d = useData();
  const [angle, setAngle] = useState<Angle>('face');
  const [preset, setPreset] = useState<'start' | '30' | '60' | '90' | 'custom'>('start');
  const [mode, setMode] = useState<'slider' | 'side'>('slider');
  const [custom, setCustom] = useState<{ a: string | null; b: string | null }>({ a: null, b: null });
  const [choosing, setChoosing] = useState<'a' | 'b' | null>(null);

  const list = d.photos.filter(p => p.kind === 'body' && p.angle === angle).sort((a, b) => a.takenAt - b.takenAt);
  const first = list[0], last = list[list.length - 1];

  let before: PhotoMeta | null = null, after: PhotoMeta | null = null;
  if (preset === 'custom') {
    before = list.find(p => p.id === custom.a) ?? null; after = list.find(p => p.id === custom.b) ?? null;
  } else if (first) {
    before = first;
    after = preset === 'start' ? last : closestTo(list, first.takenAt + Number(preset) * DAY);
  }
  if (before && after && before.takenAt > after.takenAt) [before, after] = [after, before];
  const gap = before && after ? Math.round((after.takenAt - before.takenAt) / DAY) : 0;

  return (
    <LockGate>
      <Page title="Comparer" backLabel="Photos" trailing={<Segmented value={mode} onChange={setMode} className="w-40" options={[{ value: 'slider', label: 'Curseur' }, { value: 'side', label: 'Côte à côte' }]} />}>
        <Segmented value={angle} onChange={a => { setAngle(a); setCustom({ a: null, b: null }); }} options={ANGLES} className="mb-3" />
        <div className="no-scrollbar -mx-5 mb-5 flex gap-2 overflow-x-auto px-5">
          {([['start', 'Début → aujourd\'hui'], ['30', '30 jours'], ['60', '60 jours'], ['90', '90 jours'], ['custom', 'Personnalisé']] as const).map(([v, l]) => (
            <Chip key={v} active={preset === v} onClick={() => setPreset(v)}>{l}</Chip>
          ))}
        </div>

        {list.length < 2 ? (
          <Card><Empty icon={<ArrowLeftRight size={30} />} title="Il faut au moins 2 photos" text={`Ajoute des photos « ${angleLabel(angle)} » à des dates différentes pour les comparer.`} action={<Button size="md" variant="tinted" onClick={() => go('/photos?add=body')}><Camera size={17} /> Ajouter une photo</Button>} /></Card>
        ) : (
          <>
            {preset === 'custom' && (
              <div className="mb-4 grid grid-cols-2 gap-3">
                {(['a', 'b'] as const).map(k => (
                  <Button key={k} variant="gray" size="md" onClick={() => setChoosing(k)}>
                    {k === 'a' ? 'Avant' : 'Après'} : {custom[k] ? fmtDate(list.find(p => p.id === custom[k])!.takenAt, { day: 'numeric', month: 'short' }) : 'choisir'}
                  </Button>
                ))}
              </div>
            )}
            {before && after && before.id !== after.id ? (
              <>
                {mode === 'slider' ? <BeforeAfter before={before} after={after} /> : (
                  <div className="grid grid-cols-2 gap-2">
                    {[before, after].map((p, i) => (
                      <div key={p.id}>
                        <PhotoImg id={p.id} size="full" className="aspect-[3/4] w-full rounded-[14px]" />
                        <p className="mt-1.5 text-center t-foot text-label-2">{i ? 'Après' : 'Avant'} · {fmtDate(p.takenAt, { day: 'numeric', month: 'short' })}</p>
                      </div>
                    ))}
                  </div>
                )}
                <Card className="mt-4 flex items-center justify-between p-4">
                  <div><p className="t-foot text-label-2">Avant</p><p className="t-headline">{fmtDate(before.takenAt, { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>
                  <p className="rounded-full bg-accent-soft px-3 py-1 t-sub font-semibold text-accent">+{gap} jours</p>
                  <div className="text-right"><p className="t-foot text-label-2">Après</p><p className="t-headline">{fmtDate(after.takenAt, { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>
                </Card>
                {preset !== 'start' && preset !== 'custom' && gap < Number(preset) - 10 && <p className="mt-3 px-1 t-foot text-label-2">Pas encore de photo à J+{preset} : voici la plus proche.</p>}
              </>
            ) : <Card className="p-5 text-center t-sub text-label-2">Choisis deux photos différentes.</Card>}
          </>
        )}

        {choosing && (
          <div className="fixed inset-0 z-50 flex flex-col bg-bg pt-[env(safe-area-inset-top)] anim-fade">
            <div className="flex items-center justify-between px-4 py-3">
              <span className="t-headline">Photo « {choosing === 'a' ? 'avant' : 'après'} »</span>
              <IconButton label="Fermer" onClick={() => setChoosing(null)}><X size={18} /></IconButton>
            </div>
            <div className="grid grid-cols-3 gap-[2px] overflow-y-auto px-4 pb-8">
              {[...list].reverse().map(p => (
                <button key={p.id} onClick={() => { setCustom({ ...custom, [choosing]: p.id }); setChoosing(null); }} className="relative">
                  <PhotoImg id={p.id} className="aspect-[3/4] w-full" />
                  <span className="absolute inset-x-0 bottom-0 bg-black/45 py-0.5 text-center t-cap text-white">{fmtDate(p.takenAt, { day: 'numeric', month: 'short' })}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </Page>
    </LockGate>
  );
}

function BeforeAfter({ before, after }: { before: PhotoMeta; after: PhotoMeta }) {
  const [pos, setPos] = useState(50);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const move = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (r) setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  };
  return (
    <div ref={ref} className="relative aspect-[3/4] w-full touch-none select-none overflow-hidden rounded-[18px] bg-black"
      onPointerDown={e => { drag.current = true; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); move(e.clientX); }}
      onPointerMove={e => drag.current && move(e.clientX)}
      onPointerUp={() => { drag.current = false; }}>
      <PhotoImg id={after.id} size="full" className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <PhotoImg id={before.id} size="full" className="absolute inset-0 h-full w-full" />
      </div>
      <div className="absolute inset-y-0 w-[2px] bg-white/90 shadow-[0_0_8px_rgba(0,0,0,.35)]" style={{ left: `calc(${pos}% - 1px)` }}>
        <span className="absolute top-1/2 left-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-black shadow-lg">
          <ArrowLeftRight size={18} />
        </span>
      </div>
      <span className="material absolute top-3 left-3 rounded-full px-2.5 py-1 t-cap font-semibold text-label">Avant</span>
      <span className="material absolute top-3 right-3 rounded-full px-2.5 py-1 t-cap font-semibold text-label">Après</span>
    </div>
  );
}

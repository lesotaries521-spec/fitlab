import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Search, Plus, Check, Camera, ImagePlus, Lock, ScanFace, Delete } from 'lucide-react';
import { actions, allExercises, getData, useData } from '../lib/store';
import { GROUPS } from '../lib/exercises';
import { photoUrl, processImage, putPhoto } from '../lib/photos';
import { checkPin, verifyBiometric } from '../lib/lock';
import type { Angle, Exercise, PhotoKind } from '../lib/types';
import { fmtDate, haptic, relDays, uid } from '../lib/utils';
import { Button, Chip, Segmented, Sheet, cx, inputCls, toast } from './ui';

/* ---------- Miniature photo ---------- */
export function PhotoImg({ id, size = 'thumb', className, alt = '' }: { id: string; size?: 'thumb' | 'full'; className?: string; alt?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { let on = true; photoUrl(id, size).then(u => on && setUrl(u)); return () => { on = false; }; }, [id, size]);
  return url
    ? <img src={url} alt={alt} draggable={false} className={cx('select-none object-cover', className)} />
    : <div className={cx('animate-pulse bg-fill', className)} />;
}

/* ---------- Graphique en ligne (sobre) ---------- */
export function LineChart({ points, height = 160, unit = '', color = 'var(--accent)' }: { points: { x: number; y: number }[]; height?: number; unit?: string; color?: string }) {
  const gid = useMemo(() => `g${Math.random().toString(36).slice(2)}`, []);
  if (points.length < 2) {
    return <div className="grid place-items-center t-foot text-label-2" style={{ height }}>{points.length ? 'Encore une séance pour voir la courbe' : 'Pas encore de données'}</div>;
  }
  const W = 320, H = height, pad = { t: 14, b: 22, l: 6, r: 40 };
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  let minY = Math.min(...ys), maxY = Math.max(...ys);
  if (minY === maxY) { minY -= 1; maxY += 1; }
  const span = maxY - minY; minY -= span * 0.12; maxY += span * 0.12;
  const sx = (x: number) => pad.l + ((x - minX) / (maxX - minX || 1)) * (W - pad.l - pad.r);
  const sy = (y: number) => pad.t + (1 - (y - minY) / (maxY - minY)) * (H - pad.t - pad.b);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const area = `${d} L${sx(maxX)},${H - pad.b} L${sx(minX)},${H - pad.b} Z`;
  const last = points[points.length - 1];
  const ticks = [maxY - span * 0.12, minY + span * 0.12];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} role="img" aria-label="Évolution">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".16" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="var(--separator)" strokeDasharray="2 3" />
          <text x={W - pad.r + 6} y={sy(t) + 4} fontSize="10.5" fill="var(--label-2)">{Math.round(t * 10) / 10}{unit}</text>
        </g>
      ))}
      <path d={area} fill={`url(#${gid})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={sx(last.x)} cy={sy(last.y)} r="4.5" fill={color} stroke="var(--surface)" strokeWidth="2" />
      <text x={pad.l} y={H - 5} fontSize="10.5" fill="var(--label-2)">{fmtDate(minX, { day: 'numeric', month: 'short' })}</text>
      <text x={W - pad.r} y={H - 5} fontSize="10.5" fill="var(--label-2)" textAnchor="end">{fmtDate(maxX, { day: 'numeric', month: 'short' })}</text>
    </svg>
  );
}

/* ---------- Choix d'un exercice ---------- */
export function ExercisePicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (e: Exercise) => void }) {
  const d = useData();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [newGroup, setNewGroup] = useState('Pectoraux');
  useEffect(() => { if (open) { setQ(''); setGroup(''); setCreating(false); setName(''); } }, [open]);
  const list = allExercises(d).filter(e => (!group || e.group === group) && (!q || e.name.toLowerCase().includes(q.toLowerCase())));
  const pick = (e: Exercise) => { haptic(); onPick(e); onClose(); };

  return (
    <Sheet open={open} onClose={onClose} title={creating ? 'Nouvel exercice' : 'Ajouter un exercice'} full
      action={creating ? () => { if (name.trim()) pick(actions.addCustomExercise(name.trim(), newGroup === 'Cardio' ? 'cardio' : 'strength', newGroup)); } : undefined}
      actionLabel="Créer" actionDisabled={!name.trim()}>
      {creating ? (
        <div className="space-y-4">
          <input className={inputCls} placeholder="Nom de l'exercice" value={name} onChange={e => setName(e.target.value)} autoFocus />
          <div className="flex flex-wrap gap-2">{GROUPS.map(g => <Chip key={g} active={newGroup === g} onClick={() => setNewGroup(g)}>{g}</Chip>)}</div>
        </div>
      ) : (
        <>
          <div className="relative mb-3">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-label-2" />
            <input className={cx(inputCls, '!py-2 !pl-9 t-body')} placeholder="Rechercher" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
            <Chip active={!group} onClick={() => setGroup('')}>Tous</Chip>
            {GROUPS.map(g => <Chip key={g} active={group === g} onClick={() => setGroup(g)}>{g}</Chip>)}
          </div>
          <div className="list overflow-hidden rounded-[14px] bg-surface">
            {list.map(e => (
              <button key={e.id} onClick={() => pick(e)} className="flex w-full items-center pl-4 text-left active:bg-fill">
                <span className="row-inner flex min-h-[50px] flex-1 items-center justify-between py-2 pr-4">
                  <span><span className="block t-body">{e.name}</span><span className="block t-foot text-label-2">{e.group}</span></span>
                  <Plus size={20} className="text-accent" />
                </span>
              </button>
            ))}
          </div>
          {!list.length && <p className="py-6 text-center t-sub text-label-2">Aucun exercice trouvé.</p>}
          <Button variant="tinted" size="md" className="mt-4 w-full" onClick={() => { setCreating(true); setName(q); }}><Plus size={18} /> Créer un exercice</Button>
        </>
      )}
    </Sheet>
  );
}

/* ---------- Ajout de photo ---------- */
export const ANGLES: { value: Angle; label: string }[] = [
  { value: 'face', label: 'Face' }, { value: 'gauche', label: 'Profil G' }, { value: 'droit', label: 'Profil D' }, { value: 'dos', label: 'Dos' }, { value: 'pose', label: 'Pose' },
];
export const angleLabel = (a: Angle | null) => ({ face: 'Face', gauche: 'Profil gauche', droit: 'Profil droit', dos: 'Dos', pose: 'Pose musculaire' } as Record<string, string>)[a ?? ''] ?? '';

export function AddPhotoSheet({ open, onClose, defaultKind = 'session', workoutId }: { open: boolean; onClose: () => void; defaultKind?: PhotoKind; workoutId?: string | null }) {
  const d = useData();
  const [kind, setKind] = useState<PhotoKind>(defaultKind);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [angle, setAngle] = useState<Angle>('face');
  const [wid, setWid] = useState<string>('');
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const camRef = useRef<HTMLInputElement>(null);
  const libRef = useRef<HTMLInputElement>(null);
  const recent = d.workouts.filter(w => w.end !== null).sort((a, b) => b.start - a.start).slice(0, 12);

  useEffect(() => {
    if (!open) return;
    setKind(defaultKind); setFiles([]); setCaption(''); setAngle('face');
    const latest = recent[0];
    setWid(workoutId ?? (latest && Date.now() - latest.start < 36 * 3600_000 ? latest.id : ''));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const urls = files.map(f => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach(u => URL.revokeObjectURL(u));
  }, [files]);

  async function save() {
    setBusy(true);
    try {
      for (const f of files) {
        const p = await processImage(f);
        const id = uid();
        await putPhoto(id, { full: p.full, thumb: p.thumb });
        const fresh = Date.now() - p.takenAt < 5 * 60_000 || p.takenAt > Date.now();
        actions.addPhotoMeta({
          id, kind, takenAt: fresh ? Date.now() : p.takenAt, workoutId: kind === 'session' ? (wid || null) : null,
          angle: kind === 'body' ? angle : null, caption: caption.trim(), favorite: false, width: p.width, height: p.height,
        });
      }
      haptic(12);
      toast(files.length > 1 ? `${files.length} photos ajoutées` : 'Photo ajoutée');
      onClose();
    } catch {
      toast("Impossible d'ajouter la photo", 'error');
    } finally { setBusy(false); }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Ajouter une photo" action={save} actionLabel={busy ? '…' : 'Ajouter'} actionDisabled={!files.length || busy}>
      <Segmented value={kind} onChange={setKind} className="mb-5" options={[{ value: 'session', label: 'Séance' }, { value: 'body', label: 'Transformation' }]} />
      {files.length ? (
        <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4">
          {previews.map((u, i) => <img key={i} src={u} alt="" className="h-40 w-32 shrink-0 rounded-[12px] object-cover" />)}
          <button onClick={() => libRef.current?.click()} className="press grid h-40 w-24 shrink-0 place-items-center rounded-[12px] bg-fill text-label-2"><Plus /></button>
        </div>
      ) : (
        <div className="mb-5 grid grid-cols-2 gap-3">
          <button onClick={() => camRef.current?.click()} className="press flex flex-col items-center gap-2 rounded-[16px] bg-surface py-7">
            <Camera size={28} className="text-accent" /><span className="t-headline">Prendre</span>
          </button>
          <button onClick={() => libRef.current?.click()} className="press flex flex-col items-center gap-2 rounded-[16px] bg-surface py-7">
            <ImagePlus size={28} className="text-accent" /><span className="t-headline">Importer</span>
          </button>
        </div>
      )}
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={e => { setFiles([...files, ...Array.from(e.target.files ?? [])]); e.target.value = ''; }} />
      <input ref={libRef} type="file" accept="image/*" multiple hidden onChange={e => { setFiles([...files, ...Array.from(e.target.files ?? [])]); e.target.value = ''; }} />

      {kind === 'body' ? (
        <>
          <p className="mb-2 px-1 t-foot font-semibold uppercase tracking-wide text-label-2">Angle</p>
          <Segmented value={angle} onChange={setAngle} options={ANGLES} className="mb-2" />
          <p className="mb-5 px-1 t-foot text-label-2">Même lumière, même distance, même tenue : les comparaisons seront plus parlantes.</p>
        </>
      ) : (
        <>
          <p className="mb-2 px-1 t-foot font-semibold uppercase tracking-wide text-label-2">Séance</p>
          <select value={wid} onChange={e => setWid(e.target.value)} className={cx(inputCls, 'mb-5 appearance-none')}>
            <option value="">Aucune séance</option>
            {recent.map(w => <option key={w.id} value={w.id}>{w.name} · {relDays(w.start)}</option>)}
          </select>
        </>
      )}
      <p className="mb-2 px-1 t-foot font-semibold uppercase tracking-wide text-label-2">Note</p>
      <textarea className={cx(inputCls, 'min-h-20 resize-none')} placeholder="Ressenti, contexte… (facultatif)" value={caption} onChange={e => setCaption(e.target.value)} />
      <p className="mt-4 flex items-center gap-1.5 px-1 t-foot text-label-2"><Lock size={13} /> Privée. Enregistrée uniquement sur cet appareil.</p>
    </Sheet>
  );
}

/* ---------- Verrouillage ---------- */
let unlocked = false;
const lockListeners = new Set<() => void>();
export const isUnlocked = () => unlocked || !getData().settings.lockEnabled;
export function lockNow() { unlocked = false; lockListeners.forEach(l => l()); }
function setUnlocked() { unlocked = true; lockListeners.forEach(l => l()); }
if (typeof document !== 'undefined') {
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (Date.now() - hiddenAt > 30_000) lockNow();
  });
}
export function useUnlocked() {
  const [, f] = useState(0);
  const d = useData();
  useEffect(() => { const l = () => f(x => x + 1); lockListeners.add(l); return () => { lockListeners.delete(l); }; }, []);
  return unlocked || !d.settings.lockEnabled;
}

export function LockGate({ children }: { children: ReactNode }) {
  const ok = useUnlocked();
  const d = useData();
  const [pin, setPin] = useState('');
  const [shake, setShake] = useState(false);
  const tried = useRef(false);

  async function bio() {
    if (d.settings.credentialId && await verifyBiometric(d.settings.credentialId)) { haptic(); setUnlocked(); }
  }
  useEffect(() => { if (!ok && d.settings.credentialId && !tried.current) { tried.current = true; bio(); } }, [ok]); // eslint-disable-line react-hooks/exhaustive-deps

  async function press(n: string) {
    const next = (pin + n).slice(0, 4);
    setPin(next); haptic(5);
    if (next.length === 4) {
      if (d.settings.pinHash && d.settings.pinSalt && await checkPin(next, d.settings.pinHash, d.settings.pinSalt)) { setUnlocked(); setPin(''); }
      else { setShake(true); haptic(40); setTimeout(() => { setShake(false); setPin(''); }, 450); }
    }
  }

  if (ok) return <>{children}</>;
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-8 pt-[env(safe-area-inset-top)] anim-fade">
      <Lock size={28} className="mb-4 text-label-2" />
      <p className="t-headline">Espace photos verrouillé</p>
      <p className="mt-1 t-sub text-label-2">Saisis ton code</p>
      <div className={cx('my-8 flex gap-4', shake && 'animate-[pop_.3s_ease_2]')}>
        {[0, 1, 2, 3].map(i => <span key={i} className={cx('h-3.5 w-3.5 rounded-full border-[1.5px] border-label transition-colors', pin.length > i && 'bg-label')} />)}
      </div>
      <div className="grid grid-cols-3 gap-x-6 gap-y-4">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(n => (
          <button key={n} onClick={() => press(n)} className="press h-[72px] w-[72px] rounded-full bg-fill text-[30px] font-light">{n}</button>
        ))}
        {d.settings.credentialId
          ? <button onClick={bio} aria-label="Face ID" className="press grid h-[72px] w-[72px] place-items-center rounded-full text-accent"><ScanFace size={30} /></button>
          : <span />}
        <button onClick={() => press('0')} className="press h-[72px] w-[72px] rounded-full bg-fill text-[30px] font-light">0</button>
        <button onClick={() => setPin(pin.slice(0, -1))} aria-label="Effacer" className="press grid h-[72px] w-[72px] place-items-center rounded-full text-label-2"><Delete size={26} /></button>
      </div>
    </div>
  );
}

/* ---------- Saisie numérique compacte ---------- */
export function NumField({ value, onChange, placeholder, className, step }: { value: number | null; onChange: (v: number | null) => void; placeholder?: string; className?: string; step?: string }) {
  const [txt, setTxt] = useState(value === null ? '' : String(value).replace('.', ','));
  useEffect(() => { setTxt(value === null ? '' : String(value).replace('.', ',')); }, [value]);
  return (
    <input inputMode="decimal" step={step} value={txt} placeholder={placeholder}
      onChange={e => { const v = e.target.value.replace(/[^0-9.,]/g, ''); setTxt(v); const n = parseFloat(v.replace(',', '.')); onChange(Number.isFinite(n) ? n : null); }}
      onFocus={e => e.target.select()}
      className={cx('h-9 w-full rounded-[9px] bg-fill text-center t-body tabular outline-none placeholder:text-label-3 focus:ring-2 focus:ring-accent/40', className)} />
  );
}

export function CheckButton({ done, onClick }: { done: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={done ? 'Marquer non faite' : 'Valider la série'}
      className={cx('press grid h-9 w-9 shrink-0 place-items-center rounded-[9px] transition-colors', done ? 'bg-green text-white anim-pop' : 'bg-fill text-label-3')}>
      <Check size={19} strokeWidth={3} />
    </button>
  );
}

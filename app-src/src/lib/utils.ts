export const DAY = 86_400_000;

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function startOfDay(t = Date.now()) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
export function startOfWeek(t = Date.now()) { const d = new Date(startOfDay(t)); const dow = (d.getDay() + 6) % 7; return d.getTime() - dow * DAY; }

export const fmtDate = (t: number, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) => new Date(t).toLocaleDateString('fr-FR', opts);
export const fmtDateLong = (t: number) => new Date(t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
export const fmtMonth = (t: number) => { const s = new Date(t).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); return s[0].toUpperCase() + s.slice(1); };
export const fmtTime = (t: number) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export function fmtDuration(ms: number) {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${String(m % 60).padStart(2, '0')}`;
}
export function fmtClock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}
export function fmtNumber(n: number, digits = 0) { return n.toLocaleString('fr-FR', { maximumFractionDigits: digits, minimumFractionDigits: 0 }); }

export function relDays(t: number) {
  const d = Math.round((startOfDay() - startOfDay(t)) / DAY);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return 'Hier';
  if (d < 7) return `Il y a ${d} jours`;
  return fmtDate(t, { day: 'numeric', month: 'short', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
}

/** Allure en min/km. */
export function pace(minutes: number | null, km: number | null) {
  if (!minutes || !km) return null;
  const p = minutes / km;
  const m = Math.floor(p), s = Math.round((p - m) * 60);
  return `${m}'${String(s === 60 ? 0 : s).padStart(2, '0')}"/km`;
}

/** 1RM estimée (Epley). */
export const oneRM = (w: number, reps: number) => (reps <= 1 ? w : w * (1 + reps / 30));

export function haptic(ms = 8) { try { navigator.vibrate?.(ms); } catch { /* non disponible */ } }

export const parseNum = (v: string): number | null => {
  const n = parseFloat(v.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/** Clé de jour locale AAAA-MM-JJ. */
export function dayKey(t: number | Date = Date.now()) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function keyToTime(k: string) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); }

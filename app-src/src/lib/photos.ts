/**
 * Stockage des photos dans IndexedDB, sur l'appareil uniquement.
 * Rien n'est envoyé sur internet.
 */
const DB_NAME = 'fitlab-photos';
const STORE = 'photos';
let dbp: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbp;
}

interface Stored { full: Blob; thumb: Blob }

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export const putPhoto = (id: string, v: Stored) => tx('readwrite', s => s.put(v, id));
export const getPhoto = (id: string) => tx<Stored | undefined>('readonly', s => s.get(id));
export const deletePhoto = (id: string) => tx('readwrite', s => s.delete(id));
export const clearPhotos = () => tx('readwrite', s => s.clear());

/* Cache des URL pour l'affichage */
const urlCache = new Map<string, string>();
export async function photoUrl(id: string, size: 'thumb' | 'full'): Promise<string | null> {
  const key = `${id}:${size}`;
  const hit = urlCache.get(key);
  if (hit) return hit;
  const p = await getPhoto(id);
  if (!p) return null;
  const url = URL.createObjectURL(size === 'thumb' ? p.thumb : p.full);
  urlCache.set(key, url);
  return url;
}
export function forgetUrls(id: string) {
  for (const size of ['thumb', 'full']) {
    const key = `${id}:${size}`;
    const u = urlCache.get(key);
    if (u) { URL.revokeObjectURL(u); urlCache.delete(key); }
  }
}

/** Réduit l'image et crée une miniature. */
export async function processImage(file: File): Promise<{ full: Blob; thumb: Blob; width: number; height: number; takenAt: number }> {
  const bitmap = await loadImage(file);
  const full = await resize(bitmap, 1800, 0.86);
  const thumb = await resize(bitmap, 480, 0.8);
  return { full: full.blob, thumb: thumb.blob, width: full.w, height: full.h, takenAt: file.lastModified || Date.now() };
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible')); };
    img.src = url;
  });
}

function resize(img: HTMLImageElement, max: number, q: number): Promise<{ blob: Blob; w: number; h: number }> {
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve({ blob: b, w, h }) : reject(new Error('Conversion impossible'))), 'image/jpeg', q));
}

/** Enregistre une photo sur l'appareil (feuille de partage iOS, ou téléchargement). */
export async function downloadPhoto(id: string, name: string) {
  const p = await getPhoto(id);
  if (!p) throw new Error('Photo introuvable');
  const file = new File([p.full], `${name}.jpg`, { type: 'image/jpeg' });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

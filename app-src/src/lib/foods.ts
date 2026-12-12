/**
 * Aliments courants, valeurs moyennes indicatives.
 * per = 'g' : valeurs pour 100 g (ou 100 ml) ; per = 'portion' : valeurs pour une portion.
 */
import type { NutriGrade } from './types';

export interface Food {
  name: string;
  brand?: string;
  nutriscore?: NutriGrade | null;
  code?: string; // code-barres (Open Food Facts)
  per: 'g' | 'portion';
  portion?: string; // libellé de la portion
  grams?: number; // quantité proposée par défaut (en g)
  kcal: number; protein: number; carbs: number; fat: number;
}

const g = (name: string, kcal: number, protein: number, carbs: number, fat: number, grams = 100, nutriscore: NutriGrade | null = null): Food => ({ name, per: 'g', grams, kcal, protein, carbs, fat, nutriscore });
const p = (name: string, portion: string, kcal: number, protein: number, carbs: number, fat: number, nutriscore: NutriGrade | null = null): Food => ({ name, per: 'portion', portion, kcal, protein, carbs, fat, nutriscore });

export const FOODS: Food[] = [
  // Protéines
  g('Blanc de poulet cuit', 165, 31, 0, 3.6, 150, 'a'),
  g('Steak haché 5 % cuit', 150, 26, 0, 5, 125, 'a'),
  g('Saumon cuit', 206, 22, 0, 13, 125, 'a'),
  g('Thon au naturel', 116, 26, 0, 1, 100, 'a'),
  g('Tofu ferme', 120, 13, 2, 7, 100, 'a'),
  p('Œuf', '1 œuf (50 g)', 72, 6.3, 0.4, 4.8, 'a'),
  p('Jambon blanc', '1 tranche (40 g)', 46, 8, 0.4, 1.4),
  p('Whey', '1 dose (30 g)', 120, 24, 3, 1.5),
  p('Barre protéinée', '1 barre (60 g)', 210, 20, 20, 7),
  // Féculents
  g('Riz blanc cuit', 130, 2.7, 28, 0.3, 150, 'a'),
  g('Riz complet cuit', 123, 2.7, 25.6, 1, 150, 'a'),
  g('Pâtes cuites', 131, 5, 25, 1.1, 200, 'a'),
  g('Quinoa cuit', 120, 4.4, 21, 1.9, 150, 'a'),
  g('Pommes de terre cuites', 80, 2, 17, 0.1, 200, 'a'),
  g('Patate douce cuite', 90, 2, 21, 0.2, 200, 'a'),
  g('Lentilles cuites', 116, 9, 20, 0.4, 150, 'a'),
  g('Pois chiches cuits', 164, 9, 27, 2.6, 150, 'a'),
  g("Flocons d'avoine", 372, 13.5, 59, 7, 50, 'a'),
  g('Céréales du petit-déjeuner', 375, 7.5, 82, 2.5, 40),
  g('Granola', 460, 10, 64, 18, 50),
  p('Baguette', '1/4 de baguette (60 g)', 162, 5.4, 33, 0.9),
  p('Pain complet', '1 tranche (40 g)', 99, 5.2, 16, 1.4),
  // Laitiers
  g('Lait demi-écrémé', 46, 3.3, 4.8, 1.6, 250, 'b'),
  g('Skyr nature', 63, 11, 4, 0.2, 150, 'a'),
  p('Yaourt nature', '1 pot (125 g)', 76, 4.4, 5.9, 4.1, 'a'),
  p('Emmental', '1 portion (30 g)', 114, 8.4, 0, 8.9, 'd'),
  g('Mozzarella', 254, 18, 2, 19, 60),
  // Fruits et légumes
  p('Banane', '1 banane (120 g)', 105, 1.3, 27, 0.4, 'a'),
  p('Pomme', '1 pomme (150 g)', 78, 0.4, 21, 0.3, 'a'),
  p('Orange', '1 orange (150 g)', 70, 1.3, 16, 0.2, 'a'),
  p('Avocat', '1/2 avocat (70 g)', 112, 1.4, 6, 10, 'a'),
  g('Brocoli cuit', 35, 2.4, 7, 0.4, 150, 'a'),
  g('Haricots verts cuits', 31, 1.8, 7, 0.2, 150, 'a'),
  g('Tomate', 18, 0.9, 3.9, 0.2, 120, 'a'),
  g('Salade verte', 15, 1.4, 2.9, 0.2, 80, 'a'),
  // Matières grasses et snacks
  p("Huile d'olive", '1 c. à soupe (10 g)', 90, 0, 0, 10, 'b'),
  g('Amandes', 579, 21, 22, 50, 30),
  g('Beurre de cacahuète', 588, 25, 20, 50, 20),
  p('Chocolat noir', '2 carreaux (20 g)', 110, 1.5, 6, 8.5),
  p('Miel', '1 c. à soupe (20 g)', 61, 0, 17, 0),
  p('Croissant', '1 croissant (60 g)', 250, 5, 27, 13, 'd'),
  p('Pain au chocolat', '1 pain au chocolat (70 g)', 290, 5, 32, 16, 'd'),
  // Plats
  p('Pizza', '1 part (120 g)', 300, 12, 34, 12),
  p('Burger', '1 burger', 500, 25, 40, 25),
  p('Frites', '1 portion moyenne (115 g)', 330, 4, 41, 16),
  // Boissons
  p('Jus d’orange', '1 verre (20 cl)', 90, 1.4, 20, 0.4),
  p('Soda sucré', '1 canette (33 cl)', 139, 0, 35, 0, 'e'),
  p('Bière', '1 bouteille (33 cl)', 140, 1, 11, 0),
  p('Vin', '1 verre (12,5 cl)', 105, 0, 3, 0),
  p('Café ou thé', '1 tasse', 2, 0, 0, 0),
];

export const MEALS = [
  { value: 'breakfast', label: 'Déjeuner', emoji: '🥐' },
  { value: 'lunch', label: 'Midi', emoji: '🥗' },
  { value: 'dinner', label: 'Souper', emoji: '🍽️' },
  { value: 'snack', label: 'Collations', emoji: '🍎' },
] as const;

/* ---------- Nutri-Score ---------- */
export const NUTRI_COLORS: Record<NutriGrade, string> = { a: '#038141', b: '#85bb2f', c: '#fecb02', d: '#ee8100', e: '#e63e11' };
const SCORE: Record<NutriGrade, number> = { a: 5, b: 4, c: 3, d: 2, e: 1 };
/** Nutri-Score moyen, pondéré par les calories. */
export function averageNutri(items: { kcal: number; nutriscore: NutriGrade | null }[]): NutriGrade | null {
  const rated = items.filter(i => i.nutriscore && i.kcal > 0);
  if (!rated.length) return null;
  const total = rated.reduce((s, i) => s + i.kcal, 0);
  const avg = rated.reduce((s, i) => s + SCORE[i.nutriscore!] * i.kcal, 0) / total;
  const letters: NutriGrade[] = ['e', 'd', 'c', 'b', 'a'];
  return letters[Math.min(4, Math.max(0, Math.round(avg) - 1))];
}

/* ---------- Recherche Open Food Facts (base collaborative, en ligne) ---------- */
interface OffProduct {
  code?: string; product_name?: string; product_name_fr?: string; brands?: string; nutriscore_grade?: string;
  serving_quantity?: number | string; nutriments?: Record<string, number | string | undefined>;
}
const num = (v: unknown) => { const n = typeof v === 'string' ? parseFloat(v) : (v as number); return Number.isFinite(n) ? n : 0; };

export function offToFood(x: OffProduct): Food | null {
  const n = x.nutriments ?? {};
  const kcal = num(n['energy-kcal_100g']) || num(n['energy_100g']) / 4.184;
  const name = (x.product_name_fr || x.product_name || '').trim();
  if (!name || !kcal) return null;
  const grade = (x.nutriscore_grade ?? '').toLowerCase();
  return {
    name, brand: x.brands?.split(',')[0]?.trim() || undefined, code: x.code, per: 'g',
    grams: Math.round(num(x.serving_quantity)) || 100,
    kcal: Math.round(kcal), protein: num(n['proteins_100g']), carbs: num(n['carbohydrates_100g']), fat: num(n['fat_100g']),
    nutriscore: (['a', 'b', 'c', 'd', 'e'].includes(grade) ? grade : null) as NutriGrade | null,
  };
}

export async function searchOpenFoodFacts(q: string, signal?: AbortSignal): Promise<Food[]> {
  const fields = 'code,product_name,product_name_fr,brands,nutriscore_grade,nutriments,serving_quantity';
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&lc=fr&fields=${fields}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('Recherche indisponible');
  const data = (await res.json()) as { products?: OffProduct[] };
  const seen = new Set<string>();
  return (data.products ?? []).map(offToFood).filter((f): f is Food => {
    if (!f) return false;
    const k = `${f.name}|${f.brand}`.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
}

export function defaultMeal(): 'breakfast' | 'lunch' | 'dinner' | 'snack' {
  // Déjeuner le matin, midi, souper le soir (usage suisse)
  const h = new Date().getHours();
  if (h < 11) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h >= 18 && h < 23) return 'dinner';
  return 'snack';
}

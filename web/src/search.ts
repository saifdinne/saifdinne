import { codeKey } from '../../shared/codes.ts';
import { normalize } from '../../shared/units.ts';
import type { Product } from './api.ts';

/** True when the words differ by at most one letter added, removed or changed. */
function close(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length >= b.length) i++;
    if (b.length >= a.length) j++;
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

export function searchProducts(products: Product[], query: string, limit = 60): Product[] {
  const q = normalize(query);
  const active = products.filter(p => p.active);
  if (!q) return active.slice(0, limit);
  const words = q.split(' ');
  const hits = active.filter(p => words.every(w => p.search.includes(w)) || p.barcodes.some(b => codeKey(b.code) === codeKey(query)));
  if (hits.length) {
    const rank = (p: Product) => { const n = normalize(p.name); return n.startsWith(q) ? 0 : n.includes(words[0]!) ? 1 : 2; };
    return hits.sort((a, b) => rank(a) - rank(b)).slice(0, limit);
  }
  return active.filter(p => { const own: string[] = p.search.split(' '); return words.every(w => p.search.includes(w) || (w.length > 3 && own.some(o => close(o, w) || close(o.slice(0, w.length), w)))); }).slice(0, limit);
}

interface Hit { product: Product; unitId: number | null }
/** Everything a scanned code can mean. More than one answer is a mistake in the catalogue, never a choice to make silently. */
export function codeOwners(products: Product[], text: string): Hit[] {
  const code = codeKey(text);
  if (!code) return [];
  const hits: Hit[] = [];
  for (const product of products) {
    if (!product.active) continue;
    const units = new Set<number | null>(product.barcodes.filter(b => codeKey(b.code) === code).map(b => b.unitId));
    if (codeKey(product.sku) === code) units.add(null);
    for (const unitId of units) hits.push({ product, unitId });
  }
  return hits;
}
export const sharedCode = (hits: Hit[]) => `Ce code désigne plusieurs articles : ${[...new Set(hits.map(h => `« ${h.product.name} »`))].join(', ')}. Choisissez l'article à la main, puis corrigez ses codes.`;

/** What the camera found: one article, or the reason to show. */
export function readCode(products: Product[], code: string): { hit: Hit } | { hit: null; problem: string } {
  const hits = codeOwners(products, code);
  if (hits.length === 1) return { hit: hits[0]! };
  return { hit: null, problem: hits.length ? sharedCode(hits) : `Code ${code} inconnu.` };
}

/** Articles with a code that another one, or another of their units, also has. */
export function withSharedCodes(products: Product[]) {
  const owners = new Map<string, Set<string>>(), ids = new Map<string, Set<number>>();
  for (const p of products) if (p.active) for (const [code, unit] of [[p.sku, null] as const, ...p.barcodes.map(b => [b.code, b.unitId] as const)]) {
    const key = codeKey(code);
    owners.set(key, (owners.get(key) ?? new Set()).add(`${p.id}/${unit}`));
    ids.set(key, (ids.get(key) ?? new Set()).add(p.id));
  }
  return new Set([...owners].filter(([, o]) => o.size > 1).flatMap(([key]) => [...ids.get(key)!]));
}

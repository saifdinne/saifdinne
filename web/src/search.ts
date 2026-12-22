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
  const hits = active.filter(p => words.every(w => p.search.includes(w)) || p.barcodes.some(b => b.code === query.trim()));
  if (hits.length) {
    const rank = (p: Product) => { const n = normalize(p.name); return n.startsWith(q) ? 0 : n.includes(words[0]!) ? 1 : 2; };
    return hits.sort((a, b) => rank(a) - rank(b)).slice(0, limit);
  }
  return active.filter(p => { const own: string[] = p.search.split(' '); return words.every(w => p.search.includes(w) || (w.length > 3 && own.some(o => close(o, w) || close(o.slice(0, w.length), w)))); }).slice(0, limit);
}

export function findByCode(products: Product[], text: string) {
  // The same 12-digit American code is also read as 13 digits with a zero in front.
  const plain = (c: string) => (/^0\d{12}$/.test(c) ? c.slice(1) : c);
  const code = plain(text.trim());
  if (!code) return null;
  for (const p of products) {
    if (!p.active) continue;
    const b = p.barcodes.find(x => plain(x.code) === code);
    if (b) return { product: p, unitId: b.unitId as number | null };
    if (p.sku.toLowerCase() === code.toLowerCase()) return { product: p, unitId: null };
  }
  return null;
}

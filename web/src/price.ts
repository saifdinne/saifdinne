import type { Product } from './api.ts';

/** Same rule as the server: professional price first, then the unit's own price, then the base price times the unit's size. */
export function listPrice(p: Product, unitId: number | null, pro: boolean) {
  const u = p.units.find(x => x.id === unitId);
  if (!u) return pro && p.proPrice != null ? p.proPrice : p.price;
  const scaled = (v: number) => Math.round((v * u.factor) / 1000);
  if (pro) { if (u.proPrice != null) return u.proPrice; if (u.price == null && p.proPrice != null) return scaled(p.proPrice); }
  return u.price ?? scaled(p.price);
}

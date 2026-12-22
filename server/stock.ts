import { costValue } from '../shared/units.ts';
import { audit, can, fail, need, now, once, settings, when, type Ctx } from './db.ts';

export interface Move { productId: number; locationId: number; qty: number; type: string; ref?: string | null; note?: string; unitCost?: number }

/** The only way stock changes. The database trigger keeps `stock` equal to the sum of movements. */
export function move(ctx: Ctx, m: Move) {
  if (m.qty === 0) return;
  const p = ctx.db.get('SELECT avg_cost FROM products WHERE id = ?', m.productId) ?? fail('Article introuvable.', 'not_found', 404);
  // Goods never arrive on a shelf that was removed: the plan would not show them.
  if (m.qty > 0) place(ctx, m.locationId);
  ctx.db.run('INSERT INTO stock_movements (at, product_id, location_id, qty, type, ref, unit_cost, user_id, note) VALUES (?,?,?,?,?,?,?,?,?)',
    when(ctx), m.productId, m.locationId, m.qty, m.type, m.ref ?? null, m.unitCost ?? p.avg_cost, ctx.user.id, m.note ?? '');
}

/** Refuses a location that does not exist, or no longer does. */
export function place(ctx: Ctx, id: number) {
  const l = ctx.db.get('SELECT code, active FROM locations WHERE id = ?', id) ?? fail('Emplacement introuvable.', 'not_found', 404);
  if (!l.active) fail(`L'emplacement ${l.code} a été supprimé du plan. Choisissez-en un autre.`, 'place_gone', 409);
}
export const isPlace = (ctx: Ctx, id: number) => !!ctx.db.get('SELECT 1 FROM locations WHERE id = ? AND active = 1', id);

export const stockAt = (ctx: Ctx, productId: number, locationId: number) =>
  ctx.db.get<{ qty: number }>('SELECT qty FROM stock WHERE product_id = ? AND location_id = ?', productId, locationId)?.qty ?? 0;
export const totalStock = (ctx: Ctx, productId: number) =>
  ctx.db.get<{ qty: number }>('SELECT COALESCE(SUM(qty), 0) AS qty FROM stock WHERE product_id = ?', productId)!.qty;

/**
 * Chooses where a sold quantity leaves from: the shop first, then the
 * warehouse. If the record is short, the rest goes negative at the usual
 * place, because the goods are physically leaving anyway.
 * `from` is the shelf the seller says the goods came from.
 */
export function allocate(ctx: Ctx, productId: number, qty: number, from?: number | null): { locationId: number; qty: number }[] {
  if (from) return [{ locationId: from, qty }];
  const places = ctx.db.all(`SELECT s.location_id, s.qty FROM stock s JOIN locations l ON l.id = s.location_id JOIN sites t ON t.id = l.site_id
    WHERE s.product_id = ? AND s.qty > 0 ORDER BY t.kind = 'shop' DESC, s.qty DESC`, productId);
  const out: { locationId: number; qty: number }[] = [];
  let left = qty;
  for (const p of places) {
    if (left <= 0) break;
    const take = Math.min(left, p.qty);
    out.push({ locationId: p.location_id, qty: take });
    left -= take;
  }
  if (left > 0) {
    const home = ctx.db.get('SELECT l.id FROM products p JOIN locations l ON l.id = p.default_location_id AND l.active = 1 WHERE p.id = ?', productId)?.id ?? out[0]?.locationId ?? 1;
    const same = out.find(o => o.locationId === home);
    if (same) same.qty += left; else out.push({ locationId: home, qty: left });
  }
  return out;
}

export function transfer(ctx: Ctx, input: { id: string; productId: number; fromId: number; toId: number; qty: number; note: string }) {
  need(ctx, 'stock.move');
  return once(ctx, input.id, 'transfer', () => {
    if (input.fromId === input.toId) fail("Choisissez deux emplacements différents.");
    const available = stockAt(ctx, input.productId, input.fromId);
    if (available < input.qty) fail("Il n'y a pas assez de stock enregistré à cet emplacement. Faites d'abord un comptage.", 'not_enough', 409);
    const base = { productId: input.productId, type: 'transfer', ref: input.id, note: input.note };
    move(ctx, { ...base, locationId: input.fromId, qty: -input.qty });
    move(ctx, { ...base, locationId: input.toId, qty: input.qty });
    audit(ctx, 'transfer', 'product', input.productId, { from: input.fromId, to: input.toId, qty: input.qty });
    return { ok: true };
  });
}

export function adjust(ctx: Ctx, input: { id: string; productId: number; locationId: number; qty: number; reason: string; note: string }) {
  need(ctx, 'stock.move');
  return once(ctx, input.id, 'adjust', () => {
    if (!input.qty) fail('Indiquez une quantité.');
    const p = ctx.db.get('SELECT avg_cost FROM products WHERE id = ?', input.productId) ?? fail('Article introuvable.', 'not_found', 404);
    if (input.qty > 0) place(ctx, input.locationId);
    const value = Math.abs(costValue(input.qty, p.avg_cost));
    // An unknown cost never counts as "below the limit".
    const direct = can(ctx, 'stock.approve') || (p.avg_cost > 0 && value <= settings(ctx.db).adjustmentLimit);
    const status = direct ? 'approved' : 'pending';
    const id = ctx.db.insert(`INSERT INTO adjustments (at, product_id, location_id, qty, reason, note, status, user_id, decided_by, decided_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      now(), input.productId, input.locationId, input.qty, input.reason, input.note, status, ctx.user.id, direct ? ctx.user.id : null, direct ? now() : null);
    if (direct) move(ctx, { productId: input.productId, locationId: input.locationId, qty: input.qty, type: input.reason, ref: `adj-${id}`, note: input.note });
    audit(ctx, 'adjust', 'product', input.productId, { qty: input.qty, reason: input.reason, status });
    return { id, status };
  });
}

export function decideAdjustment(ctx: Ctx, id: number, approve: boolean) {
  need(ctx, 'stock.approve');
  return ctx.db.tx(() => {
    const a = ctx.db.get(`SELECT * FROM adjustments WHERE id = ? AND status = 'pending'`, id) ?? fail('Cette demande a déjà été traitée.', 'done', 409);
    ctx.db.run('UPDATE adjustments SET status=?, decided_by=?, decided_at=? WHERE id=?', approve ? 'approved' : 'rejected', ctx.user.id, now(), id);
    if (approve) move(ctx, { productId: a.product_id, locationId: a.location_id, qty: a.qty, type: a.reason, ref: `adj-${id}`, note: a.note });
    audit(ctx, approve ? 'approve' : 'reject', 'adjustment', id);
    return { ok: true };
  });
}

export function openCount(ctx: Ctx, locationId: number) {
  need(ctx, 'stock.count');
  return ctx.db.tx(() => {
    place(ctx, locationId);
    const open = ctx.db.get(`SELECT id FROM counts WHERE location_id = ? AND status IN ('open','submitted')`, locationId);
    if (open) fail('Un comptage est déjà en cours pour cet emplacement.', 'busy', 409);
    return { id: ctx.db.insert(`INSERT INTO counts (at, location_id, status, user_id) VALUES (?,?,'open',?)`, now(), locationId, ctx.user.id) };
  });
}

/** The expected quantity is read when the line is counted, so sales made before approval stay correct. */
export function countLine(ctx: Ctx, countId: number, productId: number, counted: number) {
  need(ctx, 'stock.count');
  return ctx.db.tx(() => {
    const c = ctx.db.get(`SELECT * FROM counts WHERE id = ? AND status = 'open'`, countId) ?? fail("Ce comptage n'est plus ouvert.", 'done', 409);
    ctx.db.run(`INSERT INTO count_lines VALUES (?,?,?,?,?) ON CONFLICT (count_id, product_id) DO UPDATE SET expected=excluded.expected, counted=excluded.counted, at=excluded.at`,
      countId, productId, stockAt(ctx, productId, c.location_id), counted, now());
    return { ok: true };
  });
}
export function submitCount(ctx: Ctx, id: number) {
  need(ctx, 'stock.count');
  const missing = ctx.db.get(`SELECT COUNT(*) AS n FROM stock s JOIN counts c ON c.location_id = s.location_id WHERE c.id = ? AND s.qty <> 0
    AND NOT EXISTS (SELECT 1 FROM count_lines l WHERE l.count_id = c.id AND l.product_id = s.product_id)`, id)!.n;
  if (!ctx.db.run(`UPDATE counts SET status='submitted' WHERE id = ? AND status='open'`, id).changes) fail("Ce comptage n'est plus ouvert.", 'done', 409);
  return { missing };
}
export function decideCount(ctx: Ctx, id: number, approve: boolean) {
  need(ctx, 'stock.approve');
  return ctx.db.tx(() => {
    const c = ctx.db.get(`SELECT * FROM counts WHERE id = ? AND status = 'submitted'`, id) ?? fail('Ce comptage a déjà été traité.', 'done', 409);
    ctx.db.run('UPDATE counts SET status=?, decided_by=?, decided_at=? WHERE id=?', approve ? 'approved' : 'rejected', ctx.user.id, now(), id);
    if (approve) for (const l of ctx.db.all('SELECT * FROM count_lines WHERE count_id = ?', id))
      move(ctx, { productId: l.product_id, locationId: c.location_id, qty: l.counted - l.expected, type: 'count', ref: `count-${id}` });
    audit(ctx, approve ? 'approve' : 'reject', 'count', id);
    return { ok: true };
  });
}

export function stockTasks(ctx: Ctx) {
  const seeExpected = can(ctx, 'stock.approve');
  const counts = ctx.db.all(`SELECT c.*, l.code AS location, u.name AS user FROM counts c JOIN locations l ON l.id = c.location_id JOIN users u ON u.id = c.user_id
    WHERE c.status IN ('open','submitted') OR c.at > ? ORDER BY c.id DESC LIMIT 50`, new Date(Date.now() - 30 * 864e5).toISOString());
  return {
    adjustments: ctx.db.all(`SELECT a.*, p.name AS product, p.base_unit, l.code AS location, u.name AS user FROM adjustments a JOIN products p ON p.id = a.product_id
      JOIN locations l ON l.id = a.location_id JOIN users u ON u.id = a.user_id ORDER BY a.status = 'pending' DESC, a.id DESC LIMIT 50`),
    counts: counts.map(c => ({
      ...c,
      // Blind count: the person counting does not see what the system expects.
      lines: ctx.db.all('SELECT cl.product_id, cl.expected, cl.counted, p.name AS product, p.base_unit FROM count_lines cl JOIN products p ON p.id = cl.product_id WHERE count_id = ? ORDER BY cl.at DESC', c.id)
        .map(l => (seeExpected ? l : { ...l, expected: null })),
      toCount: c.status === 'open' ? ctx.db.all(`SELECT p.id AS product_id, p.name AS product, p.base_unit FROM stock s JOIN products p ON p.id = s.product_id WHERE s.location_id = ? AND s.qty <> 0
        AND NOT EXISTS (SELECT 1 FROM count_lines l WHERE l.count_id = ? AND l.product_id = p.id) ORDER BY p.name`, c.location_id, c.id) : [],
    })),
  };
}

/* ---- Layout ---- */
export function layout(ctx: Ctx) {
  return {
    sites: ctx.db.all('SELECT * FROM sites ORDER BY id'),
    racks: ctx.db.all('SELECT * FROM racks ORDER BY code'),
    locations: ctx.db.all('SELECT id, site_id AS siteId, code, rack_id AS rackId, bay, level FROM locations WHERE active = 1 ORDER BY code'),
  };
}
export interface RackInput { id?: number; siteId: number; code: string; name: string; x: number; y: number; width: number; depth: number; height: number; rotation: number; bays: number; levels: number }
export const locationCode = (rack: string, bay: number, level: number) => `${rack.toUpperCase()}-${String(bay).padStart(2, '0')}-N${level}`;

export function saveRack(ctx: Ctx, r: RackInput) {
  need(ctx, 'layout.write');
  const { db } = ctx;
  return db.tx(() => {
    const code = r.code.trim().toUpperCase();
    if (db.get('SELECT 1 FROM racks WHERE code = ? AND id <> ?', code, r.id ?? 0)) fail(`Le rayon ${code} existe déjà.`, 'duplicate', 409);
    const old = r.id ? db.get('SELECT * FROM racks WHERE id = ?', r.id) ?? fail('Rayon introuvable.', 'not_found', 404) : null;
    if (old && old.site_id !== r.siteId) fail('Un rayon ne change pas de site.');
    const v = [r.siteId, code, r.name, r.x, r.y, r.width, r.depth, r.height, r.rotation, r.bays, r.levels];
    let id = r.id as number;
    if (old) db.run('UPDATE racks SET site_id=?, code=?, name=?, x=?, y=?, width=?, depth=?, height=?, rotation=?, bays=?, levels=? WHERE id=?', ...v, id);
    else id = db.insert('INSERT INTO racks (site_id, code, name, x, y, width, depth, height, rotation, bays, levels) VALUES (?,?,?,?,?,?,?,?,?,?,?)', ...v);
    for (const l of db.all('SELECT * FROM locations WHERE rack_id = ?', id)) {
      const inside = l.bay <= r.bays && l.level <= r.levels;
      if (!inside && db.get('SELECT 1 FROM stock WHERE location_id = ? AND qty <> 0', l.id)) fail(`L'emplacement ${l.code} contient encore du stock.`, 'not_empty', 409);
      db.run('UPDATE locations SET code=?, active=? WHERE id=?', locationCode(code, l.bay, l.level), inside ? 1 : 0, l.id);
    }
    for (let b = 1; b <= r.bays; b++) for (let n = 1; n <= r.levels; n++) {
      if (!db.get('SELECT 1 FROM locations WHERE rack_id = ? AND bay = ? AND level = ?', id, b, n))
        db.run('INSERT INTO locations (site_id, code, rack_id, bay, level) VALUES (?,?,?,?,?)', r.siteId, locationCode(code, b, n), id, b, n);
    }
    // An article must not keep a removed shelf as its usual place. Someone chooses a new one at the next delivery.
    const homeless = db.run('UPDATE products SET default_location_id = NULL WHERE default_location_id IN (SELECT id FROM locations WHERE rack_id = ? AND active = 0)', id).changes;
    audit(ctx, old ? 'update' : 'create', 'rack', id, { code });
    return { id, homeless };
  });
}
export function saveSite(ctx: Ctx, s: { id: number; name: string; width: number; depth: number }) {
  need(ctx, 'layout.write');
  ctx.db.run('UPDATE sites SET name=?, width=?, depth=? WHERE id=?', s.name, s.width, s.depth, s.id);
  audit(ctx, 'update', 'site', s.id, s);
  return { ok: true };
}

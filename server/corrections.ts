import { formatMoney } from '../shared/units.ts';
import { audit, dayStart, fail, need, now, once, type Ctx, type Row } from './db.ts';
import { customerBalance } from './money.ts';
import { ledger } from './purchases.ts';

/**
 * Fixing an amount typed wrong. The account keeps its first entry and gets a second one with the difference.
 * The till that counted the money gets it too, even when it is closed. The journal keeps who, why, before and after.
 */
export interface Correction { id: string; kind: 'entry' | 'expense' | 'withdrawal' | 'cost'; target: number; /** The right amount. Zero cancels the entry. */ amount: number; reason: string }

const FIXABLE: Record<string, string> = { opening: 'Solde de départ', payment: 'Paiement', purchase: 'Réception' };
/** `payments`, `expenses` and the till have no link to the account entry, but they are written together, for the same person. */
const SAME_TIME = 'ABS(julianday(at) - julianday(?)) * 86400 < 1';

/** The amount of each entry after its corrections, or null when it is corrected in another way: a return, an unpaid cheque. */
export function withCurrent<T extends Row>(entries: T[]): (T & { current: number | null })[] {
  const fixed = new Map<string, number>();
  for (const e of entries) if (e.type === 'correction') fixed.set(e.ref, (fixed.get(e.ref) ?? 0) + e.amount);
  return entries.map(e => ({ ...e, current: e.type in FIXABLE ? Math.abs(e.amount + (fixed.get(`#${e.id}`) ?? 0)) : null }));
}
const corrections = (ctx: Ctx, table: 'ledger' | 'cash_movements', id: number) =>
  ctx.db.get<{ v: number }>(`SELECT COALESCE(SUM(amount), 0) AS v FROM ${table} WHERE type = 'correction' AND ref = ?`, `#${id}`)!.v;

/** Puts the difference in the till that recorded the entry. The money was counted there, so only the expected amount changes. */
function fixTill(ctx: Ctx, movement: Row, amount: number, note: string) {
  ctx.db.run(`INSERT INTO cash_movements (session_id, at, type, amount, ref, note) VALUES (?,?,'correction',?,?,?)`, movement.session_id, now(), amount, `#${movement.id}`, note);
  ctx.db.run('UPDATE cash_sessions SET expected = expected + ? WHERE id = ? AND closed_at IS NOT NULL', amount, movement.session_id);
}
const movementOf = (ctx: Ctx, type: string, userId: number, at: string, amount: number | null, note: string | null) => ctx.db.get(`SELECT * FROM cash_movements WHERE type = ? AND ${SAME_TIME}
  AND session_id IN (SELECT id FROM cash_sessions WHERE user_id = ?) AND (? IS NULL OR amount = ?) AND (? IS NULL OR note = ?) ORDER BY ABS(julianday(at) - julianday(?)), id LIMIT 1`, type, at, userId, amount, amount, note, note, at);

function fixEntry(ctx: Ctx, { target, amount, reason }: Correction) {
  const { db } = ctx;
  const e = db.get('SELECT * FROM ledger WHERE id = ?', target) ?? fail('Opération introuvable.', 'not_found', 404);
  const label = FIXABLE[e.type] ?? fail('Cette opération ne se corrige pas ici. Utilisez un retour, ou marquez le paiement impayé.');
  const sign = e.type === 'payment' ? -1 : 1, customer = e.customer_id != null;
  const current = sign * (e.amount + corrections(ctx, 'ledger', e.id));
  check(current, amount);
  const party = db.get(`SELECT name FROM ${customer ? 'customers' : 'suppliers'} WHERE id = ?`, e.customer_id ?? e.supplier_id)!.name as string;
  if (e.type === 'payment') {
    if (customer && amount - current > customerBalance(ctx, e.customer_id)) fail('Le montant dépasse ce que le client doit.');
    const p = db.get(`SELECT * FROM payments WHERE ${customer ? 'customer_id' : 'supplier_id'} = ? AND sale_id IS NULL AND direction = ? AND method = ? AND amount = ? AND ${SAME_TIME} ORDER BY status = 'bounced', ABS(julianday(at) - julianday(?)), id LIMIT 1`,
      e.customer_id ?? e.supplier_id, customer ? 'in' : 'out', e.note, current, e.at, e.at) ?? fail('Paiement introuvable.', 'not_found', 404);
    if (p.status === 'bounced') fail('Ce paiement est déjà marqué impayé : le montant est de nouveau dû.', 'done', 409);
    if (amount) db.run('UPDATE payments SET amount = ? WHERE id = ?', amount, p.id);
    else db.run(`UPDATE payments SET status = 'bounced', reference = ? WHERE id = ?`, ['Annulé', p.reference].filter(Boolean).join(' : '), p.id);
    const m = e.note === 'cash' && movementOf(ctx, customer ? 'customer' : 'supplier', e.user_id, e.at, customer ? -e.amount : e.amount, null);
    if (m) fixTill(ctx, m, (customer ? 1 : -1) * (amount - current), `${party} : ${reason}`);
  }
  // The invoice that arrives later is compared with this total.
  if (e.type === 'purchase') db.run('UPDATE receipts SET total = ? WHERE number = ?', amount, e.ref);
  ledger(ctx, { ...(customer ? { customerId: e.customer_id } : { supplierId: e.supplier_id }), type: 'correction', amount: sign * (amount - current), ref: `#${e.id}`, note: reason });
  journal(ctx, customer ? 'customer' : 'supplier', e.customer_id ?? e.supplier_id, party, `${label}${e.type === 'purchase' ? ` ${e.ref}` : ''}`, current, amount, reason);
}

function fixExpense(ctx: Ctx, { target, amount, reason }: Correction) {
  const x = ctx.db.get('SELECT * FROM expenses WHERE id = ?', target) ?? fail('Dépense introuvable.', 'not_found', 404);
  check(x.amount, amount);
  if (x.from_till) {
    const m = movementOf(ctx, 'expense', x.user_id, x.at, null, [x.category, x.note].filter(Boolean).join(' : ')) ?? fail('Mouvement de caisse introuvable.', 'not_found', 404);
    fixTill(ctx, m, x.amount - amount, `${x.category} : ${reason}`);
  }
  if (amount) ctx.db.run('UPDATE expenses SET amount = ? WHERE id = ?', amount, x.id);
  else ctx.db.run('DELETE FROM expenses WHERE id = ?', x.id);
  journal(ctx, 'expense', x.id, [x.category, x.note].filter(Boolean).join(' : '), 'Dépense', x.amount, amount, reason);
}
function fixWithdrawal(ctx: Ctx, { target, amount, reason }: Correction) {
  const m = ctx.db.get(`SELECT * FROM cash_movements WHERE id = ? AND type = 'withdrawal'`, target) ?? fail('Retrait introuvable.', 'not_found', 404);
  const current = -(m.amount + corrections(ctx, 'cash_movements', m.id));
  check(current, amount);
  fixTill(ctx, m, current - amount, `Retrait : ${reason}`);
  journal(ctx, 'cash', m.session_id, m.note, 'Retrait', current, amount, reason);
}
/** Sales already made keep the cost of their day. Only the value of the stock and the next sales change. */
function fixCost(ctx: Ctx, { target, amount, reason }: Correction) {
  const p = ctx.db.get('SELECT name, avg_cost FROM products WHERE id = ?', target) ?? fail('Article introuvable.', 'not_found', 404);
  const old = Math.round(p.avg_cost / 1000);
  if (old === amount) fail('Ce montant est déjà enregistré.');
  ctx.db.run('UPDATE products SET avg_cost = ? WHERE id = ?', amount * 1000, target);
  journal(ctx, 'product', target, p.name, 'Coût moyen', old, amount, reason);
}

function check(current: number, amount: number) {
  if (current <= 0) fail('Cette opération est déjà annulée.', 'done', 409);
  if (current === amount) fail('Ce montant est déjà enregistré.');
}
const journal = (ctx: Ctx, entity: string, id: number, name: string, label: string, from: number, to: number, reason: string) =>
  audit(ctx, 'correct', entity, id, { name, from, to, reason, flags: [`${label} : ${formatMoney(from)} → ${formatMoney(to)}. Motif : ${reason}`] });

export function correct(ctx: Ctx, input: Correction) {
  need(ctx, 'admin');
  return once(ctx, input.id, 'correction', () => {
    ({ entry: fixEntry, expense: fixExpense, withdrawal: fixWithdrawal, cost: fixCost })[input.kind](ctx, input);
    return { ok: true };
  });
}

/** Money spent in a period, line by line. Money taken by the owner is listed too, but it is not an expense of the shop. */
export function listSpending(ctx: Ctx, from: string, to: string) {
  need(ctx, 'finance.view');
  const range = [dayStart(from), dayStart(to, 1)];
  return ctx.db.all<{ kind: 'expense' | 'withdrawal'; id: number; at: string; label: string; amount: number; user: string }>(`SELECT * FROM (
      SELECT 'expense' AS kind, x.id, x.at, x.category || CASE x.note WHEN '' THEN '' ELSE ' : ' || x.note END AS label, x.amount, u.name AS user FROM expenses x JOIN users u ON u.id = x.user_id WHERE x.at >= ? AND x.at < ?
      UNION ALL
      SELECT 'withdrawal', m.id, m.at, m.note, -m.amount - COALESCE((SELECT SUM(c.amount) FROM cash_movements c WHERE c.session_id = m.session_id AND c.type = 'correction' AND c.ref = '#' || m.id), 0), u.name
        FROM cash_movements m JOIN cash_sessions s ON s.id = m.session_id JOIN users u ON u.id = s.user_id WHERE m.type = 'withdrawal' AND m.at >= ? AND m.at < ?
    ) WHERE amount > 0 ORDER BY at DESC LIMIT 300`, ...range, ...range);
}

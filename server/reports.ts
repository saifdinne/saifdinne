import { countSharedCodes } from './catalog.ts';
import { can, dayStart, fail, LOCAL_DAY, need, now, today, type Ctx } from './db.ts';

const HT = (t: string, v: string) => `${t} * 100.0 / (100 + ${v})`;
const COST = (l: string, qty = `${l}.qty`) => `${qty} * 1.0 * ${l}.factor / 1000 * ${l}.unit_cost / 1000000`;

const daysAgo = (n: number) => new Date(Date.now() + 3600_000 - n * 864e5).toISOString().slice(0, 10);

/** What needs attention now. Shown on the home page; money figures only with the finance permission. */
export function home(ctx: Ctx) {
  const { db } = ctx;
  const one = (sql: string, ...a: unknown[]) => (db.get<{ v: number }>(sql, ...a)?.v ?? 0);
  const low = db.all(`SELECT p.id, p.name, p.sku, p.base_unit, p.min_stock, COALESCE(SUM(s.qty),0) AS qty FROM products p LEFT JOIN stock s ON s.product_id = p.id
    WHERE p.active = 1 AND p.min_stock > 0 GROUP BY p.id HAVING COALESCE(SUM(s.qty),0) < p.min_stock ORDER BY COALESCE(SUM(s.qty),0) * 1.0 / p.min_stock LIMIT 8`);
  const negative = db.all(`SELECT p.id, p.name, p.base_unit, l.code, s.qty FROM stock s JOIN products p ON p.id = s.product_id JOIN locations l ON l.id = s.location_id WHERE s.qty < 0 ORDER BY s.qty LIMIT 20`);
  const base = {
    low, negative,
    noPrice: one('SELECT COUNT(*) AS v FROM products WHERE active = 1 AND price = 0'),
    pendingAdjustments: one(`SELECT COUNT(*) AS v FROM adjustments WHERE status = 'pending'`),
    pendingCounts: one(`SELECT COUNT(*) AS v FROM counts WHERE status = 'submitted'`),
    draftOrders: one(`SELECT COUNT(*) AS v FROM purchase_orders WHERE status = 'draft'`),
    pendingReceipts: one(`SELECT COUNT(*) AS v FROM pending_receipts WHERE status = 'pending'`),
    openDocuments: can(ctx, 'stock.receive') ? one(`SELECT COUNT(*) AS v FROM documents WHERE status = 'open'`) : 0,
    sharedCodes: countSharedCodes(ctx),
    products: one('SELECT COUNT(*) AS v FROM products WHERE active = 1'),
    mySales: one(`SELECT COUNT(*) AS v FROM sales WHERE user_id = ? AND at >= ?`, ctx.user.id, dayStart(today())),
  };
  if (!can(ctx, 'finance.view')) return base;
  const days = db.all(`SELECT ${LOCAL_DAY('at')} AS day, SUM(total) AS total, COUNT(*) AS n FROM sales WHERE at >= ? GROUP BY day`, dayStart(daysAgo(13)));
  return {
    ...base,
    days: Array.from({ length: 14 }, (_, i) => daysAgo(13 - i)).map(day => ({ day, total: days.find(d => d.day === day)?.total ?? 0, n: days.find(d => d.day === day)?.n ?? 0 })),
    receivables: one('SELECT SUM(amount) AS v FROM ledger WHERE customer_id IS NOT NULL'),
    payables: one('SELECT SUM(amount) AS v FROM ledger WHERE supplier_id IS NOT NULL'),
    dueSoon: one(`SELECT COUNT(*) AS v FROM payments WHERE status = 'pending' AND due_date IS NOT NULL AND due_date <= ?`, daysAgo(-7)),
    review: db.all(`SELECT a.id, a.at, a.action, a.entity, a.entity_id, a.detail, u.name AS user FROM audit_log a LEFT JOIN users u ON u.id = a.user_id WHERE a.review = 1 AND a.reviewed_at IS NULL ORDER BY a.id DESC LIMIT 20`),
    toReview: one('SELECT COUNT(*) AS v FROM audit_log WHERE review = 1 AND reviewed_at IS NULL'),
  };
}

/** The entry stays in the journal, with who looked at it. */
export function markReviewed(ctx: Ctx, id: number) {
  need(ctx, 'finance.view');
  if (!ctx.db.run('UPDATE audit_log SET reviewed_at = ?, reviewed_by = ? WHERE id = ? AND review = 1 AND reviewed_at IS NULL', now(), ctx.user.id, id).changes) fail('Déjà vérifié.', 'done', 409);
  return { ok: true };
}

export function report(ctx: Ctx, from: string, to: string) {
  need(ctx, 'finance.view');
  const { db } = ctx;
  const inRange = (c: string) => `${c} >= ? AND ${c} < ?`;
  const range = [dayStart(from), dayStart(to, 1)];
  const sold = db.get(`SELECT COUNT(DISTINCT s.id) AS n, SUM(l.total) AS ttc, SUM(${HT('l.total', 'l.vat_rate')}) AS ht, SUM(${COST('l')}) AS cost,
    SUM(CASE WHEN l.product_id IS NULL OR l.unit_cost = 0 THEN ${HT('l.total', 'l.vat_rate')} ELSE 0 END) AS unknown FROM sale_lines l JOIN sales s ON s.id = l.sale_id WHERE ${inRange('s.at')}`, ...range)!;
  const back = db.get(`SELECT SUM(r.total) AS ttc, SUM(${HT('r.total', 'l.vat_rate')}) AS ht, SUM(CASE WHEN r.restocked = 1 THEN ${COST('l', 'r.qty')} ELSE 0 END) AS cost
    FROM return_lines r JOIN sale_lines l ON l.id = r.sale_line_id JOIN returns x ON x.id = r.return_id WHERE ${inRange('x.at')}`, ...range)!;
  const round = (v: unknown) => Math.round(Number(v ?? 0));
  const revenue = round(sold.ht) - round(back.ht);
  const cost = round(sold.cost) - round(back.cost);
  const expenses = db.all(`SELECT category, SUM(amount) AS total FROM expenses WHERE ${inRange('at')} GROUP BY category ORDER BY total DESC`, ...range);
  const losses = round(db.get(`SELECT SUM(-qty * 1.0 * unit_cost / 1000000) AS v FROM stock_movements WHERE type IN ('damaged','missing','own_use','count','found') AND ${inRange('at')}`, ...range)!.v);
  return {
    sales: sold.n, revenueTtc: round(sold.ttc) - round(back.ttc), revenue, cost, margin: revenue - cost, returns: round(back.ttc), unknownCost: round(sold.unknown), expenses, losses,
    payments: db.all(`SELECT method, SUM(amount) AS total, COUNT(*) AS n FROM payments WHERE direction = 'in' AND status <> 'bounced' AND ${inRange('at')} GROUP BY method ORDER BY total DESC`, ...range),
    creditGiven: round(db.get(`SELECT SUM(credit) AS v FROM sales WHERE ${inRange('at')}`, ...range)!.v),
    days: db.all(`SELECT ${LOCAL_DAY('at')} AS day, SUM(total) AS total, COUNT(*) AS n FROM sales WHERE ${inRange('at')} GROUP BY day ORDER BY day`, ...range),
    top: db.all(`SELECT l.product_id AS id, l.label AS name, SUM(l.total) AS total, SUM(${HT('l.total', 'l.vat_rate')} - ${COST('l')}) AS margin, SUM(l.qty * 1.0 * l.factor / 1000) AS qty, p.base_unit
      FROM sale_lines l JOIN sales s ON s.id = l.sale_id LEFT JOIN products p ON p.id = l.product_id WHERE ${inRange('s.at')} GROUP BY COALESCE(l.product_id, l.label) ORDER BY total DESC LIMIT 15`, ...range)
      .map(t => ({ ...t, margin: round(t.margin), qty: round(t.qty) })),
    missed: db.all(`SELECT label, COUNT(*) AS n FROM missed_sales WHERE ${inRange('at')} GROUP BY label ORDER BY n DESC LIMIT 15`, ...range),
    stockValue: round(db.get('SELECT SUM(s.qty * 1.0 * p.avg_cost / 1000000) AS v FROM stock s JOIN products p ON p.id = s.product_id WHERE s.qty > 0')!.v),
    dead: db.all(`SELECT p.id, p.name, p.base_unit, SUM(s.qty) AS qty, SUM(s.qty * 1.0 * p.avg_cost / 1000000) AS value,
        (SELECT MAX(m.at) FROM stock_movements m WHERE m.product_id = p.id AND m.type = 'sale') AS last_sale
      FROM products p JOIN stock s ON s.product_id = p.id WHERE NOT EXISTS (SELECT 1 FROM stock_movements m WHERE m.product_id = p.id AND m.at > ? AND m.type IN ('sale','purchase','opening'))
      GROUP BY p.id HAVING SUM(s.qty) > 0 ORDER BY value DESC LIMIT 20`, new Date(Date.now() - 90 * 864e5).toISOString()).map(d => ({ ...d, value: round(d.value) })),
  };
}

/**
 * Replenishment by simple rule: below the minimum, order up to the maximum.
 * Quantities already on order are subtracted. The daily pace over 60 days helps the buyer judge.
 */
export function replenishment(ctx: Ctx) {
  need(ctx, 'purchases.write');
  return ctx.db.all(`SELECT p.id, p.sku, p.name, p.base_unit, p.min_stock, p.max_stock, COALESCE((SELECT SUM(qty) FROM stock WHERE product_id = p.id), 0) AS qty,
      COALESCE((SELECT SUM((l.qty - l.received) * l.factor / 1000) FROM purchase_order_lines l JOIN purchase_orders o ON o.id = l.order_id WHERE l.product_id = p.id AND o.status IN ('draft','approved','partial') AND l.received < l.qty), 0) AS ordered,
      COALESCE((SELECT -SUM(qty) FROM stock_movements WHERE product_id = p.id AND type IN ('sale','return') AND at > ?), 0) AS sold,
      (SELECT r.supplier_id FROM receipt_lines rl JOIN receipts r ON r.id = rl.receipt_id WHERE rl.product_id = p.id ORDER BY r.id DESC LIMIT 1) AS supplier_id
    FROM products p WHERE p.active = 1 AND p.min_stock > 0 ORDER BY p.name`, new Date(Date.now() - 60 * 864e5).toISOString())
    .filter(p => p.qty + p.ordered < p.min_stock)
    .map(p => ({ ...p, suggested: Math.max(p.max_stock, p.min_stock) - Math.max(0, p.qty) - p.ordered, daysLeft: p.sold > 0 ? Math.max(0, Math.round((p.qty * 60) / p.sold)) : null }));
}

export const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  // A leading = + - @ can run as a formula in Excel, except for plain numbers.
  const safe = /^[=+\-@\t]/.test(s) && !/^-?[\d\s.,]+$/.test(s) ? `'${s}` : s;
  return /[;"\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

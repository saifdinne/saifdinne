import { lineTotal, toBase, withoutVat } from '../shared/units.ts';
import { audit, can, dayStart, fail, need, nextNumber, now, once, settings, type Ctx, type Row } from './db.ts';
import { addPayment, cashIn, cashOut, customerBalance, type Method } from './money.ts';
import { ledger, unitOf } from './purchases.ts';
import { allocate, move } from './stock.ts';

export interface SaleInput {
  id: string; docType: 'ticket' | 'invoice'; customerId: number | null; project: string; offline: boolean; draftId?: number | null;
  lines: { productId: number | null; unitId: number | null; label?: string; qty: number; unitPrice: number }[];
  payments: { method: Method; amount: number; reference: string; dueDate: string | null }[];
}

export function createSale(ctx: Ctx, input: SaleInput) {
  need(ctx, 'sales.sell');
  return once(ctx, input.id, 'sale', () => {
    const { db } = ctx;
    if (!input.lines.length) fail('Le panier est vide.');
    const conf = settings(db);
    const customer = input.customerId ? db.get('SELECT * FROM customers WHERE id = ? AND active = 1', input.customerId) ?? fail('Client introuvable.', 'not_found', 404) : null;
    const flags: string[] = [];
    /** Online, a broken rule stops the sale. A sale made offline already happened, so it is saved and flagged. */
    const rule = (broken: boolean, message: string, code: string) => {
      if (!broken) return;
      if (input.offline) flags.push(message); else fail(message, code, 403);
    };

    const lines = input.lines.map(l => {
      if (!l.productId) {
        if (!l.label?.trim()) fail("Décrivez l'article divers.");
        if (l.unitPrice <= 0) fail("Indiquez le prix de l'article divers.");
        return { ...l, label: l.label!.trim(), unit: 'pièce', factor: 1000, base: 0, list: l.unitPrice, total: lineTotal(l.qty, l.unitPrice), vat: conf.vatRate, cost: 0 };
      }
      const u = unitOf(ctx, l.productId, l.unitId);
      const list = customer?.kind === 'pro' && u.proPrice != null ? u.proPrice : u.price;
      const floor = Math.ceil((list * (100 - conf.maxDiscount)) / 100);
      if (!can(ctx, 'sales.discount')) {
        rule(list === 0, `« ${u.product.name} » n'a pas encore de prix de vente.`, 'no_price');
        rule(l.unitPrice < floor, `Le prix de « ${u.product.name} » est inférieur au minimum autorisé.`, 'discount');
      }
      const base = toBase(l.qty, u.factor);
      if (base <= 0) fail('Quantité trop petite.');
      return { ...l, label: u.product.name as string, unit: u.name, factor: u.factor, base, list, total: lineTotal(l.qty, l.unitPrice), vat: u.product.vat_rate as number, cost: u.product.avg_cost as number };
    });

    const stamp = input.docType === 'invoice' ? conf.stampDuty : 0;
    const total = lines.reduce((a, l) => a + l.total, 0) + stamp;
    const paid = input.payments.reduce((a, p) => a + p.amount, 0);
    if (paid > total) fail('Le paiement dépasse le total.');
    const credit = total - paid;
    if (input.docType === 'invoice' && !customer) fail('Une facture doit avoir un client.');
    if (credit > 0) {
      if (!customer) fail('Une vente à crédit doit avoir un client.', 'customer_required');
      const after = customerBalance(ctx, customer!.id) + credit;
      if (!can(ctx, 'credit.override')) rule(after > customer!.credit_limit, 'Le plafond de crédit de ce client serait dépassé.', 'credit_limit');
    }

    const number = nextNumber(db, input.docType === 'invoice' ? 'F' : 'T');
    db.run('INSERT INTO sales (id, number, doc_type, at, customer_id, project, stamp, total, credit, user_id, offline) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      input.id, number, input.docType, now(), input.customerId, input.project.trim(), stamp, total, credit, ctx.user.id, input.offline ? 1 : 0);
    for (const l of lines) {
      db.run('INSERT INTO sale_lines (sale_id, product_id, label, unit_name, factor, qty, list_price, unit_price, total, vat_rate, unit_cost) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        input.id, l.productId, l.label, l.unit, l.factor, l.qty, l.list, l.unitPrice, l.total, l.vat, l.cost);
      if (l.productId) for (const a of allocate(ctx, l.productId, l.base)) move(ctx, { productId: l.productId, locationId: a.locationId, qty: -a.qty, type: 'sale', ref: number, unitCost: l.cost });
    }
    for (const p of input.payments) {
      addPayment(ctx, { ...p, saleId: input.id, customerId: input.customerId });
      if (p.method === 'cash') cashIn(ctx, p.amount, 'sale', number);
    }
    if (credit > 0) ledger(ctx, { customerId: customer!.id, type: 'sale', amount: credit, ref: number, note: input.project });
    if (input.draftId) db.run('UPDATE drafts SET closed = 1 WHERE id = ?', input.draftId);
    const discounted = lines.some(l => l.unitPrice < l.list);
    audit(ctx, 'create', 'sale', input.id, { number, total, credit, ...(discounted ? { discounted } : {}), ...(flags.length ? { flags } : {}) }, flags.length > 0);
    return { id: input.id, number, total, credit };
  });
}

export function saleDetail(ctx: Ctx, id: string) {
  const sale = ctx.db.get(`SELECT s.*, u.name AS user, c.name AS customer, c.address AS customer_address, c.tax_id AS customer_tax_id, c.phone AS customer_phone
    FROM sales s JOIN users u ON u.id = s.user_id LEFT JOIN customers c ON c.id = s.customer_id WHERE s.id = ?`, id) ?? fail('Vente introuvable.', 'not_found', 404);
  const lines = ctx.db.all(`SELECT l.id, l.product_id, l.label, l.unit_name, l.factor, l.qty, l.unit_price, l.list_price, l.total, l.vat_rate, p.sku,
    COALESCE((SELECT SUM(qty) FROM return_lines WHERE sale_line_id = l.id), 0) AS returned FROM sale_lines l LEFT JOIN products p ON p.id = l.product_id WHERE sale_id = ? ORDER BY l.id`, id);
  const vat = [...Map.groupBy(lines, l => l.vat_rate)].map(([rate, ls]) => {
    const ttc = ls.reduce((a, l) => a + l.total, 0);
    const ht = withoutVat(ttc, rate);
    return { rate, ht, vat: ttc - ht };
  });
  return {
    ...sale as Row, lines, vat, payments: ctx.db.all('SELECT * FROM payments WHERE sale_id = ? ORDER BY id', id),
    returns: ctx.db.all('SELECT * FROM returns WHERE sale_id = ? ORDER BY at', id), shop: settings(ctx.db),
  };
}
export function listSales(ctx: Ctx, from: string, to: string, q: string) {
  const all = can(ctx, 'finance.view') || can(ctx, 'sales.return');
  return ctx.db.all(`SELECT s.id, s.number, s.at, s.doc_type, s.total, s.credit, s.project, s.offline, u.name AS user, c.name AS customer,
    COALESCE((SELECT SUM(total) FROM returns WHERE sale_id = s.id), 0) AS returned
    FROM sales s JOIN users u ON u.id = s.user_id LEFT JOIN customers c ON c.id = s.customer_id
    WHERE s.at >= ? AND s.at < ? AND (? OR s.user_id = ?) AND (? = '' OR s.number LIKE ? OR c.name LIKE ? OR s.project LIKE ?) ORDER BY s.at DESC LIMIT 500`,
    dayStart(from), dayStart(to, 1), all ? 1 : 0, ctx.user.id, q, `%${q}%`, `%${q}%`, `%${q}%`);
}

export function createReturn(ctx: Ctx, input: { id: string; saleId: string; refund: 'cash' | 'credit'; lines: { saleLineId: number; qty: number; restock: boolean }[] }) {
  need(ctx, 'sales.return');
  return once(ctx, input.id, 'return', () => {
    const { db } = ctx;
    const sale = db.get('SELECT * FROM sales WHERE id = ?', input.saleId) ?? fail('Vente introuvable.', 'not_found', 404);
    if (!input.lines.length) fail('Choisissez au moins un article à reprendre.');
    if (new Set(input.lines.map(l => l.saleLineId)).size !== input.lines.length) fail('Une ligne apparaît deux fois.');
    // Refunds use the price paid on the original sale, whatever the price is today.
    const lines = input.lines.map(l => {
      const s = db.get('SELECT * FROM sale_lines WHERE id = ? AND sale_id = ?', l.saleLineId, input.saleId) ?? fail('Ligne introuvable.', 'not_found', 404);
      const done = db.get('SELECT COALESCE(SUM(qty),0) AS qty, COALESCE(SUM(total),0) AS total FROM return_lines WHERE sale_line_id = ?', s.id)!;
      if (l.qty <= 0 || done.qty + l.qty > s.qty) fail(`La quantité reprise dépasse la quantité vendue pour « ${s.label} ».`, 'too_much', 409);
      const amount = done.qty + l.qty === s.qty ? s.total - done.total : Math.round((s.total * l.qty) / s.qty);
      return { ...l, s, amount };
    });
    const total = lines.reduce((a, l) => a + l.amount, 0);
    if (input.refund === 'cash') {
      const refunded = db.get(`SELECT COALESCE(SUM(total),0) AS v FROM returns WHERE sale_id = ? AND refund = 'cash'`, sale.id)!.v;
      // Only money that really came in can go out in cash: a cheque that is not cleared does not count.
      const received = db.get(`SELECT COALESCE(SUM(amount),0) AS v FROM payments WHERE sale_id = ? AND status = 'done'`, sale.id)!.v;
      if (refunded + total > received) fail('Cette vente n\'a pas été entièrement payée. Déduisez le retour du compte client.', 'not_paid', 409);
    } else if (!sale.customer_id) fail("Cette vente n'a pas de client : remboursez en espèces.");
    const number = nextNumber(db, 'AV');
    db.run('INSERT INTO returns (id, number, sale_id, at, total, refund, user_id) VALUES (?,?,?,?,?,?,?)', input.id, number, sale.id, now(), total, input.refund, ctx.user.id);
    for (const l of lines) {
      const restock = l.restock && !!l.s.product_id;
      db.run('INSERT INTO return_lines (return_id, sale_line_id, qty, total, restocked) VALUES (?,?,?,?,?)', input.id, l.s.id, l.qty, l.amount, restock ? 1 : 0);
      if (restock) {
        const from = db.get(`SELECT location_id FROM stock_movements WHERE type = 'sale' AND ref = ? AND product_id = ? ORDER BY qty LIMIT 1`, sale.number, l.s.product_id)?.location_id ?? 1;
        move(ctx, { productId: l.s.product_id, locationId: from, qty: toBase(l.qty, l.s.factor), type: 'return', ref: number, unitCost: l.s.unit_cost });
      }
    }
    if (input.refund === 'cash') { if (total) cashOut(ctx, total, 'refund', '', number); }
    else ledger(ctx, { customerId: sale.customer_id, type: 'return', amount: -total, ref: number });
    audit(ctx, 'return', 'sale', sale.id, { number, total, refund: input.refund });
    return { number, total };
  });
}

export function saveDraft(ctx: Ctx, input: { id: string; kind: 'quote' | 'hold'; customerId: number | null; total: number; cart: unknown }) {
  need(ctx, 'sales.sell');
  return once(ctx, input.id, 'draft', () => {
    const number = nextNumber(ctx.db, input.kind === 'quote' ? 'D' : 'ATT');
    const id = ctx.db.insert('INSERT INTO drafts (number, kind, at, customer_id, total, cart, user_id) VALUES (?,?,?,?,?,?,?)', number, input.kind, now(), input.customerId, input.total, JSON.stringify(input.cart), ctx.user.id);
    return { id, number };
  });
}
export function listDrafts(ctx: Ctx) {
  need(ctx, 'sales.sell');
  return ctx.db.all(`SELECT d.*, c.name AS customer, u.name AS user FROM drafts d LEFT JOIN customers c ON c.id = d.customer_id JOIN users u ON u.id = d.user_id WHERE d.closed = 0 ORDER BY d.id DESC LIMIT 100`)
    .map(d => ({ ...d, cart: JSON.parse(d.cart) }));
}
export function closeDraft(ctx: Ctx, id: number) {
  need(ctx, 'sales.sell');
  ctx.db.run('UPDATE drafts SET closed = 1 WHERE id = ?', id);
  return { ok: true };
}
export function missedSale(ctx: Ctx, input: { label: string; productId: number | null; qty: number | null }) {
  need(ctx, 'sales.sell');
  ctx.db.run('INSERT INTO missed_sales (at, label, product_id, qty, user_id) VALUES (?,?,?,?,?)', now(), input.label, input.productId, input.qty, ctx.user.id);
  return { ok: true };
}

import { toBase, withVat } from '../shared/units.ts';
import { audit, can, fail, need, nextNumber, now, once, type Ctx } from './db.ts';
import { move, stockAt, totalStock } from './stock.ts';
import { cashOut, type Method } from './money.ts';

export interface OrderLine { productId: number; unitId: number | null; qty: number; unitCost: number }

export function unitOf(ctx: Ctx, productId: number, unitId: number | null) {
  const p = ctx.db.get('SELECT * FROM products WHERE id = ?', productId) ?? fail('Article introuvable.', 'not_found', 404);
  if (!unitId) return { product: p, name: p.base_unit as string, factor: 1000, price: p.price as number, proPrice: p.pro_price as number | null };
  const u = ctx.db.get('SELECT * FROM product_units WHERE id = ? AND product_id = ?', unitId, productId) ?? fail('Unité introuvable.', 'not_found', 404);
  const scaled = (v: number | null) => (v == null ? null : Math.round((v * u.factor) / 1000));
  return { product: p, name: u.name as string, factor: u.factor as number, price: (u.price ?? scaled(p.price)) as number, proPrice: (u.pro_price ?? (u.price == null ? scaled(p.pro_price) : null)) as number | null };
}

export function saveSupplier(ctx: Ctx, s: { id?: number; name: string; phone: string; address: string; taxId: string; note: string; active: boolean; opening?: number }) {
  need(ctx, 'suppliers.write');
  return ctx.db.tx(() => {
    if (ctx.db.get('SELECT 1 FROM suppliers WHERE name = ? AND id <> ?', s.name, s.id ?? 0)) fail('Ce fournisseur existe déjà.', 'duplicate', 409);
    const v = [s.name, s.phone, s.address, s.taxId, s.note, s.active ? 1 : 0];
    let id = s.id as number;
    if (id) ctx.db.run('UPDATE suppliers SET name=?, phone=?, address=?, tax_id=?, note=?, active=? WHERE id=?', ...v, id);
    else {
      id = ctx.db.insert('INSERT INTO suppliers (name, phone, address, tax_id, note, active) VALUES (?,?,?,?,?,?)', ...v);
      if (s.opening) ledger(ctx, { supplierId: id, type: 'opening', amount: s.opening });
    }
    audit(ctx, 'save', 'supplier', id, { name: s.name });
    return { id };
  });
}

export function ledger(ctx: Ctx, e: { customerId?: number; supplierId?: number; type: string; amount: number; ref?: string; note?: string }) {
  if (e.amount) ctx.db.run('INSERT INTO ledger (at, customer_id, supplier_id, type, amount, ref, note, user_id) VALUES (?,?,?,?,?,?,?,?)',
    now(), e.customerId ?? null, e.supplierId ?? null, e.type, e.amount, e.ref ?? null, e.note ?? '', ctx.user.id);
}

export function listSuppliers(ctx: Ctx) {
  const money = can(ctx, 'suppliers.write') || can(ctx, 'finance.view');
  return ctx.db.all(`SELECT s.*, COALESCE((SELECT SUM(amount) FROM ledger WHERE supplier_id = s.id), 0) AS balance FROM suppliers s ORDER BY name`)
    .map(({ balance, ...s }) => ({ ...s, balance: money ? balance as number : null }));
}
export function supplierDetail(ctx: Ctx, id: number) {
  if (!can(ctx, 'finance.view')) need(ctx, 'suppliers.write');
  return {
    entries: ctx.db.all('SELECT l.*, u.name AS user FROM ledger l LEFT JOIN users u ON u.id = l.user_id WHERE supplier_id = ? ORDER BY l.id DESC LIMIT 200', id),
    receipts: ctx.db.all('SELECT id, number, doc_number, at, total FROM receipts WHERE supplier_id = ? ORDER BY id DESC LIMIT 100', id),
  };
}

export function saveOrder(ctx: Ctx, input: { id: string; supplierId: number; note: string; lines: OrderLine[] }) {
  need(ctx, 'purchases.write');
  return once(ctx, input.id, 'order', () => {
    const s = ctx.db.get('SELECT active FROM suppliers WHERE id = ?', input.supplierId);
    if (!s?.active) fail("Ce fournisseur n'est pas autorisé.");
    if (!input.lines.length) fail('Ajoutez au moins un article.');
    const number = nextNumber(ctx.db, 'BC');
    const id = ctx.db.insert(`INSERT INTO purchase_orders (number, supplier_id, at, status, note, user_id) VALUES (?,?,?,'draft',?,?)`, number, input.supplierId, now(), input.note, ctx.user.id);
    for (const l of input.lines) {
      const u = unitOf(ctx, l.productId, l.unitId);
      ctx.db.run('INSERT INTO purchase_order_lines (order_id, product_id, unit_name, factor, qty, unit_cost) VALUES (?,?,?,?,?,?)', id, l.productId, u.name, u.factor, l.qty, l.unitCost);
    }
    audit(ctx, 'create', 'order', id, { number });
    return { id, number };
  });
}
export function setOrderStatus(ctx: Ctx, id: number, status: 'approved' | 'cancelled') {
  need(ctx, 'purchases.approve');
  const from = status === 'approved' ? ['draft', 'draft'] : ['draft', 'approved'];
  if (!ctx.db.run('UPDATE purchase_orders SET status=?, approved_by=? WHERE id=? AND status IN (?,?)', status, ctx.user.id, id, ...from).changes)
    fail("L'état de cette commande a changé entre-temps.", 'done', 409);
  audit(ctx, status, 'order', id);
  return { ok: true };
}
export function listOrders(ctx: Ctx) {
  const lines = Map.groupBy(ctx.db.all('SELECT l.*, p.name AS product, p.base_unit, p.default_location_id FROM purchase_order_lines l JOIN products p ON p.id = l.product_id'), l => l.order_id);
  return ctx.db.all(`SELECT o.*, s.name AS supplier, u.name AS user FROM purchase_orders o JOIN suppliers s ON s.id = o.supplier_id JOIN users u ON u.id = o.user_id ORDER BY o.id DESC LIMIT 200`)
    .map(o => ({ ...o, lines: lines.get(o.id) ?? [], total: (lines.get(o.id) ?? []).reduce((a, l) => a + Math.round((l.qty * l.unit_cost) / 1000), 0) }));
}

export interface ReceiveInput {
  id: string; supplierId: number; orderId: number | null; docNumber: string; extraCost: number;
  lines: { productId: number; unitId: number | null; orderLineId?: number | null; qty: number; unitCost: number; locationId: number }[];
}
/** Unit costs are entered before VAT, as on a supplier invoice. The debt recorded includes VAT. */
export function receive(ctx: Ctx, input: ReceiveInput) {
  need(ctx, 'stock.receive');
  return once(ctx, input.id, 'receive', () => {
    const { db } = ctx;
    if (!input.lines.length) fail('Ajoutez au moins un article.');
    if (!db.get('SELECT 1 FROM suppliers WHERE id = ? AND active = 1', input.supplierId)) fail("Ce fournisseur n'est pas autorisé.");
    const doc = input.docNumber.trim() || null;
    if (doc && db.get('SELECT 1 FROM receipts WHERE supplier_id = ? AND doc_number = ?', input.supplierId, doc))
      fail(`Le document ${doc} de ce fournisseur est déjà enregistré.`, 'duplicate', 409);
    if (input.orderId) {
      const o = db.get('SELECT * FROM purchase_orders WHERE id = ?', input.orderId);
      if (!o || o.supplier_id !== input.supplierId || !['approved', 'partial'].includes(o.status)) fail("Cette commande n'est pas approuvée ou est déjà terminée.", 'done', 409);
    }
    const lines = input.lines.map(l => {
      const ol = l.orderLineId ? db.get('SELECT * FROM purchase_order_lines WHERE id = ? AND order_id = ? AND product_id = ?', l.orderLineId, input.orderId, l.productId) ?? fail('Ligne de commande introuvable.') : null;
      const u = ol ? { name: ol.unit_name as string, factor: ol.factor as number } : unitOf(ctx, l.productId, l.unitId);
      return { ...l, ol, u, base: toBase(l.qty, u.factor), ht: Math.round((l.qty * l.unitCost) / 1000) };
    });
    if (lines.some(l => l.base <= 0)) fail('Les quantités doivent être supérieures à zéro.');
    const goods = lines.reduce((a, l) => a + l.ht, 0);
    const vat = (id: number) => db.get('SELECT vat_rate FROM products WHERE id = ?', id)!.vat_rate as number;
    const total = lines.reduce((a, l) => a + withVat(l.ht, vat(l.productId)), 0) + input.extraCost;
    const number = nextNumber(db, 'BR');
    const id = db.insert('INSERT INTO receipts (number, supplier_id, order_id, doc_number, at, extra_cost, total, user_id) VALUES (?,?,?,?,?,?,?,?)',
      number, input.supplierId, input.orderId, doc, now(), input.extraCost, total, ctx.user.id);
    for (const l of lines) {
      const value = l.ht + (goods ? Math.round((input.extraCost * l.ht) / goods) : 0);
      const before = Math.max(0, totalStock(ctx, l.productId));
      const old = db.get('SELECT avg_cost FROM products WHERE id = ?', l.productId)!.avg_cost as number;
      const unitCost = Math.round((value * 1e6) / l.base);
      const avg = Math.round((before * old + value * 1e6) / (before + l.base));
      move(ctx, { productId: l.productId, locationId: l.locationId, qty: l.base, type: 'purchase', ref: number, unitCost });
      if (value > 0) db.run('UPDATE products SET avg_cost = ? WHERE id = ?', avg, l.productId);
      db.run('INSERT INTO receipt_lines (receipt_id, product_id, location_id, unit_name, factor, qty, unit_cost) VALUES (?,?,?,?,?,?,?)', id, l.productId, l.locationId, l.u.name, l.u.factor, l.qty, l.unitCost);
      if (l.ol) db.run('UPDATE purchase_order_lines SET received = received + ? WHERE id = ?', l.qty, l.ol.id);
    }
    if (input.orderId) {
      const open = db.get('SELECT 1 FROM purchase_order_lines WHERE order_id = ? AND received < qty', input.orderId);
      db.run('UPDATE purchase_orders SET status = ? WHERE id = ?', open ? 'partial' : 'received', input.orderId);
    }
    ledger(ctx, { supplierId: input.supplierId, type: 'purchase', amount: total, ref: number, note: doc ?? '' });
    audit(ctx, 'receive', 'receipt', id, { number, total }, !input.orderId && !can(ctx, 'purchases.approve'));
    return { id, number, total };
  });
}

export function supplierReturn(ctx: Ctx, input: { id: string; supplierId: number; productId: number; locationId: number; qty: number; amount: number; note: string }) {
  need(ctx, 'suppliers.write');
  return once(ctx, input.id, 'supplier_return', () => {
    if (stockAt(ctx, input.productId, input.locationId) < input.qty) fail("Il n'y a pas assez de stock à cet emplacement.", 'not_enough', 409);
    const number = nextNumber(ctx.db, 'RF');
    move(ctx, { productId: input.productId, locationId: input.locationId, qty: -input.qty, type: 'supplier_return', ref: number, note: input.note });
    ledger(ctx, { supplierId: input.supplierId, type: 'return', amount: -input.amount, ref: number, note: input.note });
    audit(ctx, 'return', 'supplier', input.supplierId, { number, amount: input.amount });
    return { number };
  });
}

export function paySupplier(ctx: Ctx, input: { id: string; supplierId: number; method: Method; amount: number; reference: string; dueDate: string | null; fromTill: boolean }) {
  need(ctx, 'suppliers.write');
  return once(ctx, input.id, 'pay_supplier', () => {
    const s = ctx.db.get('SELECT name FROM suppliers WHERE id = ?', input.supplierId) ?? fail('Fournisseur introuvable.', 'not_found', 404);
    ctx.db.run(`INSERT INTO payments (at, direction, supplier_id, method, amount, reference, due_date, status, user_id) VALUES (?,'out',?,?,?,?,?,?,?)`,
      now(), input.supplierId, input.method, input.amount, input.reference, input.dueDate, ['cheque', 'bill'].includes(input.method) ? 'pending' : 'done', ctx.user.id);
    if (input.method === 'cash' && input.fromTill) cashOut(ctx, input.amount, 'supplier', s.name);
    ledger(ctx, { supplierId: input.supplierId, type: 'payment', amount: -input.amount, ref: input.reference, note: input.method });
    audit(ctx, 'pay', 'supplier', input.supplierId, { amount: input.amount, method: input.method });
    return { ok: true };
  });
}

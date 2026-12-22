import assert from 'node:assert/strict';
import { test } from 'node:test';
import { importProducts, listProducts, productChanges, saveProduct } from '../server/catalog.ts';
import { receive, saveOrder, setOrderStatus } from '../server/purchases.ts';
import { createSale } from '../server/sales.ts';
import * as stock from '../server/stock.ts';
import { saveRack } from '../server/stock.ts';
import { DT, uid, world } from './helpers.ts';

const code = (c: string) => (e: any) => e.code === c;

test('buy by the box, sell by the piece', () => {
  const w = world();
  const id = w.product({ price: 100, units: [{ name: 'boîte de 200', factor: 200 * DT, price: 15 * DT, proPrice: null }] });
  const unitId = w.db.get('SELECT id FROM product_units WHERE product_id = ?', id)!.id;
  receive(w.admin, { id: uid(), supplierId: w.supplierId, orderId: null, docNumber: 'F1', extraCost: 0, lines: [{ productId: id, unitId, qty: 3 * DT, unitCost: 10 * DT, locationId: 1 }] });
  assert.equal(w.qty(id), 600 * DT);
  assert.equal(w.db.get('SELECT avg_cost FROM products WHERE id = ?', id)!.avg_cost, 50_000); // 50 millimes a piece
  createSale(w.employee, w.sale(id, 7 * DT, 100));
  createSale(w.employee, { ...w.sale(id, 1 * DT, 15 * DT), lines: [{ productId: id, unitId, qty: DT, unitPrice: 15 * DT }] });
  assert.equal(w.qty(id), 393 * DT);
  assert.ok(w.consistent());
});

test('cost is a weighted average and includes transport', () => {
  const w = world();
  const id = w.product();
  w.stockUp(id, 10 * DT, 1 * DT);
  receive(w.admin, { id: uid(), supplierId: w.supplierId, orderId: null, docNumber: '', extraCost: 10 * DT, lines: [{ productId: id, unitId: null, qty: 10 * DT, unitCost: 2 * DT, locationId: 1 }] });
  assert.equal(w.db.get('SELECT avg_cost FROM products WHERE id = ?', id)!.avg_cost, 2_000_000); // (10×1 + 10×2 + 10) / 20
});

test('a repeated delivery is recorded once', () => {
  const w = world();
  const id = w.product();
  const input = { id: uid(), supplierId: w.supplierId, orderId: null, docNumber: 'BL-77', extraCost: 0, lines: [{ productId: id, unitId: null, qty: 5 * DT, unitCost: DT, locationId: 1 }] };
  const a = receive(w.admin, input);
  assert.deepEqual(receive(w.admin, input), a, 'same request sent twice');
  assert.throws(() => receive(w.admin, { ...input, id: uid() }), code('duplicate'), 'same supplier document typed twice');
  assert.equal(w.qty(id), 5 * DT);
});

test('orders need approval and accept partial deliveries', () => {
  const w = world();
  const id = w.product();
  const order = saveOrder(w.employee, { id: uid(), supplierId: w.supplierId, note: '', lines: [{ productId: id, unitId: null, qty: 10 * DT, unitCost: DT }] });
  const orderLineId = w.db.get('SELECT id FROM purchase_order_lines WHERE order_id = ?', order.id)!.id;
  const deliver = (qty: number) => receive(w.employee, { id: uid(), supplierId: w.supplierId, orderId: order.id, docNumber: '', extraCost: 0, lines: [{ productId: id, unitId: null, orderLineId, qty, unitCost: DT, locationId: 1 }] });
  assert.throws(() => deliver(DT), code('done'));
  assert.throws(() => setOrderStatus(w.employee, order.id, 'approved'), code('forbidden'));
  setOrderStatus(w.admin, order.id, 'approved');
  const status = () => w.db.get('SELECT status FROM purchase_orders WHERE id = ?', order.id)!.status;
  deliver(4 * DT);
  assert.equal(status(), 'partial');
  deliver(6 * DT);
  assert.equal(status(), 'received');
  assert.throws(() => deliver(DT), code('done'));
  assert.equal(w.qty(id), 10 * DT);
});

test('a transfer moves stock once and cannot take more than is there', () => {
  const w = world();
  const id = w.product();
  w.stockUp(id, 10 * DT, DT, 2);
  const t = { id: uid(), productId: id, fromId: 2, toId: 1, qty: 6 * DT, note: '' };
  stock.transfer(w.employee, t);
  stock.transfer(w.employee, t);
  assert.equal(stock.stockAt(w.admin, id, 1), 6 * DT);
  assert.throws(() => stock.transfer(w.employee, { ...t, id: uid() }), code('not_enough'));
  assert.equal(w.qty(id), 10 * DT);
  assert.ok(w.consistent());
});

test('an employee reports damage and an administrator approves it', () => {
  const w = world();
  const id = w.product();
  w.stockUp(id, 10 * DT);
  const r = stock.adjust(w.employee, { id: uid(), productId: id, locationId: 1, qty: -2 * DT, reason: 'damaged', note: '' });
  assert.equal(r.status, 'pending');
  assert.equal(w.qty(id), 10 * DT);
  assert.throws(() => stock.decideAdjustment(w.employee, r.id, true), code('forbidden'));
  stock.decideAdjustment(w.admin, r.id, true);
  assert.throws(() => stock.decideAdjustment(w.admin, r.id, true), code('done'));
  assert.equal(w.qty(id), 8 * DT);
});

test('a sale made between counting and approval is not lost', () => {
  const w = world();
  const id = w.product();
  w.stockUp(id, 10 * DT);
  const c = stock.openCount(w.employee, 1);
  stock.countLine(w.employee, c.id, id, 9 * DT); // one is missing
  createSale(w.employee, w.sale(id, 3 * DT, 2 * DT));
  stock.submitCount(w.employee, c.id);
  stock.decideCount(w.admin, c.id, true);
  assert.equal(w.qty(id), 6 * DT); // 10 - 1 missing - 3 sold
  assert.ok(w.consistent());
});

test('movements cannot be changed or deleted', () => {
  const w = world();
  w.stockUp(w.product(), DT);
  assert.throws(() => w.db.run('UPDATE stock_movements SET qty = 5'), /append-only/);
  assert.throws(() => w.db.run('DELETE FROM stock_movements'), /append-only/);
});

test('a rack creates its location codes and protects occupied ones', () => {
  const w = world();
  const rack = { siteId: 2, code: 'a03', name: '', x: 0, y: 0, width: 300, depth: 60, height: 200, rotation: 0, bays: 2, levels: 3 };
  const { id } = stock.saveRack(w.admin, rack);
  const loc = w.db.get(`SELECT id FROM locations WHERE code = 'A03-02-N3'`)!.id;
  assert.equal(w.db.get('SELECT COUNT(*) AS n FROM locations WHERE rack_id = ?', id)!.n, 6);
  w.stockUp(w.product(), DT, DT, loc);
  assert.throws(() => stock.saveRack(w.admin, { ...rack, id, bays: 1 }), code('not_empty'));
  assert.throws(() => stock.saveRack(w.employee, { ...rack, id }), code('forbidden'));
});

test('barcodes are unique and prices need permission', () => {
  const w = world();
  w.product({ barcodes: [{ code: '619000' }] });
  assert.throws(() => w.product({ barcodes: [{ code: '619000' }] }), code('duplicate'));
  const base = { name: 'Vis', category: '', brand: '', specs: '', synonyms: '', baseUnit: 'pièce', price: 5 * DT, proPrice: null, vatRate: 19, minStock: 0, maxStock: 0, defaultLocationId: null, active: true, units: [], barcodes: [] };
  const { id } = saveProduct(w.employee, base);
  assert.equal(w.db.get('SELECT price FROM products WHERE id = ?', id)!.price, 0, 'an employee creates the article, the price stays to be set');
});

test('import is all or nothing and can be repeated', () => {
  const w = world();
  const good = 'Référence;Désignation;Unité;Prix;Prix d\'achat;Stock\nV1;Vis 4x40;pièce;0,150;0,080;500\nC1;Câble 2,5;m;1,900;1,2;100,5';
  assert.equal(importProducts(w.admin, good, true).saved, false);
  assert.equal(w.db.get('SELECT COUNT(*) AS n FROM products')!.n, 0);
  assert.deepEqual(importProducts(w.admin, good, false), { created: 2, updated: 0, errors: [], saved: true });
  const cable = w.db.get(`SELECT id FROM products WHERE sku = 'C1'`)!.id;
  assert.equal(w.qty(cable), 100_500);
  const bad = importProducts(w.admin, 'Référence;Désignation;Prix\nV2;Vis;1\nV3;;1\nV4;Clou;abc', false);
  assert.equal(bad.saved, false);
  assert.deepEqual(bad.errors.map(e => e.row), [3, 4]);
  assert.equal(w.db.get('SELECT COUNT(*) AS n FROM products')!.n, 2);
  const again = importProducts(w.admin, 'Référence;Désignation;Prix\nV1;Vis 4x40;0,200', false);
  assert.equal(again.updated, 1);
  assert.equal(w.db.get(`SELECT base_unit FROM products WHERE sku = 'V1'`)!.base_unit, 'pièce');
});

test('a device receives only the articles that changed', () => {
  const w = world();
  const a = w.product({ name: 'A' }), b = w.product({ name: 'B' });
  const first = productChanges(w.admin, '');
  assert.ok(first.full);
  assert.equal(first.products.length, 2);
  assert.deepEqual(productChanges(w.admin, first.tag).products, []);
  w.stockUp(b, 5000);
  const next = productChanges(w.admin, first.tag);
  assert.ok(!next.full);
  assert.deepEqual(next.products.map(p => [p.id, p.qty]), [[b, 5000]]);
  // The answer is the same as the full list would give, units and barcodes included.
  w.product({ id: a, name: 'A2', units: [{ name: 'boîte', factor: 10_000, price: null, proPrice: null }], barcodes: [{ code: '123' }] });
  const last = productChanges(w.admin, next.tag);
  assert.deepEqual(last.products, listProducts(w.admin).filter(p => p.id === a));
  // Costs depend on the permission, and a tag from another start or a restored database is not trusted.
  const clerk = productChanges(w.employee, last.tag);
  assert.ok(clerk.full && !('avgCost' in clerk.products[0]!));
  assert.ok(productChanges(w.admin, `${last.tag}000`).full);
  assert.ok(productChanges(w.admin, 'autre.1.1').full);
});

test('renaming a rack updates the articles stored there', () => {
  const w = world();
  const rack = { siteId: 1, code: 'Z1', name: '', x: 0, y: 0, width: 100, depth: 50, height: 200, rotation: 0, bays: 1, levels: 1 };
  const { id } = saveRack(w.admin, rack);
  const p = w.product();
  w.stockUp(p, 1000, 1000, w.db.get('SELECT id FROM locations WHERE rack_id = ?', id)!.id);
  const { tag } = productChanges(w.admin, '');
  saveRack(w.admin, { ...rack, id, code: 'Z2' });
  assert.equal(productChanges(w.admin, tag).products[0]!.stock[0]!.code, 'Z2-01-N1');
});

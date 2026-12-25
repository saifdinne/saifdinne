import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { test, type TestContext } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { listProducts, saveProduct } from '../server/catalog.ts';
import { Documents, type DocumentRow } from '../server/documents.ts';
import { type Reading } from '../server/reading.ts';
import { saveSupplier, saveOrder, setOrderStatus, decideReceipt, pendingReceipts } from '../server/purchases.ts';
import { checkTotals, type Draft, type Action } from '../shared/documents.ts';
import { uid, world } from './helpers.ts';
import { folder } from './server.ts';

function desk(t: TestContext) {
  const w = world();
  const { admin, db, employee, supplierId } = w;
  const productId = w.product({ defaultLocationId: 1 });
  let counter = 0;
  let next: Reading;
  const docs = new Documents(db, folder(t), async () => next);
  t.after(async () => { await docs.close(); db.raw.close(); });
  const newPaper = async (number: string, extra: Partial<Reading> = {}) => {
    next = {
      text: 'FOURNISSEUR', kind: 'invoice', date: '2026-12-01', number, ttc: false,
      totals: { ht: 10000, vat: 1900, stamp: null, ttc: 11900 },
      lines: [{ ref: 'R01', label: 'VIS', qty: 10000, price: 1000, amount: 10000, vat: 19, box: { x0: 0, x1: 1, y0: 0.1, y1: 0.2 } }],
      ...extra,
    };
    // Only the image header is used when the reader is substituted.
    const photo = Buffer.from([255, 216, 255, 192, 0, 11, 8, 0, 100, 0, 80, 1, 1, 17, 0, 255, 217, ++counter]);
    const { id } = docs.addPage(admin, { id: uid(), documentId: null, photo });
    await setImmediate();
    return id;
  };
  const get = (id: number) => docs.detail(admin, id);
  const edit = (id: number, patch: Partial<Draft> = {}, line = {}) => {
    const { draft, version } = get(id);
    Object.assign(draft, patch);
    if (draft.lines.length) Object.assign(draft.lines[0]!, { productId, locationId: 1, delivered: 10000 }, line);
    return docs.save(admin, id, version, draft);
  };
  const post = (id: number, action: Action = 'receive', who = admin) =>
    docs.confirm(who, id, { action, version: get(id).version, id: uid() });
  const debt = () => db.get('SELECT SUM(amount) v FROM ledger WHERE supplier_id=?', supplierId)!.v;
  const pending = async () => {
    const order = saveOrder(admin, { id: uid(), supplierId, note: '', lines: [{ productId, unitId: null, qty: 5000, unitCost: 1000 }] });
    setOrderStatus(admin, order.id, 'approved');
    const id = await newPaper('F01');
    edit(id, { orderId: order.id });
    const result = post(id, 'receive', employee);
    assert.ok(result.pendingId);
    return { id, pendingId: result.pendingId };
  };
  return { ...w, docs, productId, newPaper, edit, post, get, debt, pending };
}

test('rephotographing an invoice attached to a delivery note cannot add stock a second time', async t => {
  const s = desk(t);
  const bl = await s.newPaper('BL-1', { kind: 'delivery' });
  s.edit(bl);
  const { receiptId } = s.post(bl);
  const original = await s.newPaper('F-99');
  s.edit(original, { receiptId });
  s.post(original, 'attach');
  const second = await s.newPaper('F-99');
  s.edit(second);
  const before = [s.qty(s.productId), s.debt()];
  assert.throws(() => s.post(second, 'receive', s.employee), /déjà/);
  assert.deepEqual([s.qty(s.productId), s.debt()], before);
});

test('correcting the supplier invalidates matches learned from the first supplier', async t => {
  const s = desk(t);
  const one = await s.newPaper('F01');
  s.edit(one);
  s.post(one);
  const other = saveSupplier(s.admin, { name: 'Autre société', phone: '', address: '', taxId: '', note: '', active: true }).id;
  const id = await s.newPaper('F02');
  const { version, draft } = s.get(id);
  assert.equal(draft.lines[0]!.productId, s.productId);
  draft.supplierId = other;
  const saved = s.docs.save(s.admin, id, version, draft);
  assert.equal(saved.draft.lines[0]!.productId, null);
});

test('a rejected receipt cannot teach the next invoice a product match', async t => {
  const s = desk(t);
  const { pendingId } = await s.pending();
  decideReceipt(s.admin, pendingId, false);
  assert.equal(s.get(await s.newPaper('F02')).draft.lines[0]!.productId, null);
});

test('a rejected receipt must never appear as an unqualified successful receipt in the list', async t => {
  const s = desk(t);
  const { id, pendingId } = await s.pending();
  decideReceipt(s.admin, pendingId, false);
  assert.equal(s.get(id).pending?.status, 'rejected');
  const row = (s.docs.list(s.admin) as DocumentRow[]).find(r => r.id === id)!;
  assert.equal(row.approval, 'rejected');
});

test('a fully received TTC invoice for 1,000 screws preserves its gross amount', async t => {
  const s = desk(t);
  const id = await s.newPaper('F03');
  const r = s.edit(id, { ttc: true, totals: { ht: 67227, vat: 12773, ttc: 80000, stamp: null } },
    { qty: 1000000, delivered: 1000000, price: 80, amount: 80000 });
  assert.equal(checkTotals(r.draft).ok, true);
  s.post(id);
  assert.equal(s.debt(), 80000);
});

test('the total check must flag a missing line VAT if the fallback changes the bill', async t => {
  const s = desk(t);
  const id = await s.newPaper('F04');
  const r = s.edit(id, { totals: { ht: 10000, vat: 700, stamp: null, ttc: 10700 } }, { vat: null });
  assert.equal(checkTotals(r.draft).ok, false);
  assert.throws(() => s.post(id), /TVA/);
  assert.equal(s.qty(s.productId), 0);
  s.edit(id, {}, { vat: 7 });
  s.post(id);
  assert.equal(s.debt(), 10700);
});

test('an invoice with no recognised lines can still be filed against a known delivery', async t => {
  const s = desk(t);
  const bl = await s.newPaper('BL-2', { kind: 'delivery' });
  s.edit(bl);
  const { receiptId } = s.post(bl);
  const id = await s.newPaper('F-5', { lines: [] });
  s.edit(id, { receiptId });
  assert.equal(s.post(id, 'attach').receiptId, receiptId);
  assert.equal(s.qty(s.productId), 10000);
});

test('repeating the exact same request records one receipt only', async t => {
  const s = desk(t);
  const id = await s.newPaper('F-6');
  const { version } = s.edit(id);
  const request = { id: uid(), version, action: 'receive' as const };
  const r = s.docs.confirm(s.admin, id, request);
  assert.deepEqual(s.docs.confirm(s.admin, id, request), r);
  assert.deepEqual([s.qty(s.productId), s.debt()], [10000, 11900]);
});

test('changing a unit after counting requires reconfirmation before posting a different quantity', async t => {
  const s = desk(t);
  const a = s.product({ name: 'Boîte de vis', units: [{ name: 'boîte', factor: 10000, price: null, proPrice: null }] });
  const product = listProducts(s.admin).find(p => p.id === a)!;
  const unit = product.units[0]!;
  const id = await s.newPaper('F-7');
  const reviewed = s.edit(id, {}, { productId: a, unitId: unit.id });
  saveProduct(s.admin, { ...product, units: [{ ...unit, factor: 12000 }] });
  try { s.docs.confirm(s.admin, id, { action: 'receive', version: reviewed.version, id: uid() }); }
  catch (e) { assert.match(String(e), /unité|conditionnement|modifi|vérifi/i); return; }
  assert.equal(s.qty(a), 100000, 'ten boxes of ten were counted');
});

test('the same product in pieces and boxes can be received in a different order', async t => {
  const s = desk(t);
  const a = s.product({ units: [{ name: 'boîte', factor: 10000, price: null, proPrice: null }] });
  const unitId = listProducts(s.admin).find(p => p.id === a)!.units[0]!.id;
  const order = saveOrder(s.admin, { id: uid(), supplierId: s.supplierId, note: '', lines: [
    { productId: a, unitId: null, qty: 1000, unitCost: 100 },
    { productId: a, unitId, qty: 1000, unitCost: 1000 },
  ] });
  setOrderStatus(s.admin, order.id, 'approved');
  const id = await s.newPaper('F-8');
  const { version, draft } = s.get(id);
  const line = { ...draft.lines[0]!, productId: a, qty: 1000, delivered: 1000, locationId: 1 };
  draft.orderId = order.id;
  draft.lines = [{ ...line, unitId, amount: 1000 }, { ...line, unitId: null, price: 100, amount: 100, ref: 'R02' }];
  draft.totals = { ht: 1100, vat: 209, ttc: 1309, stamp: null };
  s.docs.save(s.admin, id, version, draft);
  s.post(id);
  assert.equal(s.qty(a), 11000);
  assert.equal(s.debt(), 1309);
});

test('unordered invoice waits for approval and only then teaches the supplier code', async t => {
  const s = desk(t);
  const id = await s.newPaper('F-10');
  s.edit(id);
  const { pendingId } = s.post(id, 'receive', s.employee);
  assert.ok(pendingId);
  assert.equal(s.qty(s.productId), 0);
  const [approval] = pendingReceipts(s.admin);
  assert.equal(approval?.documentId, id);
  assert.equal(approval?.total, 11900);
  assert.equal(s.get(await s.newPaper('F11')).draft.lines[0]!.productId, null);
  const copy = await s.newPaper('f- 10');
  s.edit(copy);
  assert.throws(() => s.post(copy), /déjà/);
  decideReceipt(s.admin, pendingId, true);
  assert.equal(s.qty(s.productId), 10000);
  assert.equal(s.debt(), 11900);
  assert.equal(s.get(await s.newPaper('F12')).draft.lines[0]!.productId, s.productId);
  assert.throws(() => s.post(copy), /déjà/);
});

test('partial TTC receipt charges the counted quantity and a single stamp', async t => {
  const s = desk(t);
  const id = await s.newPaper('F-11');
  s.edit(id, { ttc: true, totals: { ht: 67227, vat: 12773, ttc: 81000, stamp: 1000 } },
    { qty: 1000000, delivered: 500000, price: 80, amount: 80000 });
  s.post(id);
  assert.equal(s.debt(), 41000);
  assert.equal(s.qty(s.productId), 500000);
});

test('a box changed during pending approval cannot silently change the count', async t => {
  const s = desk(t);
  const productId = s.product({ units: [{ name: 'boîte', factor: 10000, price: null, proPrice: null }] });
  const p = listProducts(s.admin).find(p => p.id === productId)!;
  const unit = p.units[0]!;
  const id = await s.newPaper('F-12');
  s.edit(id, {}, { productId, unitId: unit.id });
  const { pendingId } = s.post(id, 'receive', s.employee);
  assert.ok(pendingId);
  saveProduct(s.admin, { ...p, units: [{ ...unit, factor: 12000 }] });
  assert.throws(() => decideReceipt(s.admin, pendingId, true), /conditionnement/);
  assert.equal(s.qty(productId), 0);
  assert.equal(s.get(id).pending?.status, 'pending');
});

test('a few millimes of rounding do not block an invoice, and the debt is what the paper says', async t => {
  const s = desk(t);
  const id = await s.newPaper('F-20', { totals: { ht: 10000, vat: 1905, stamp: 1000, ttc: 12905 } });
  assert.deepEqual(checkTotals(s.edit(id).draft).problems, []);
  s.post(id, 'receive', s.admin);
  assert.equal(s.debt(), 12905);
});

test('transport is owed with its VAT, and is part of what the goods cost', async t => {
  const s = desk(t);
  // Printed beside the total of the goods, or inside it.
  for (const [number, ht] of [['F-21', 10000], ['F-22', 12000]] as const) {
    const id = await s.newPaper(number, { totals: { ht, vat: 2280, stamp: 1000, ttc: 15280 } }), before = s.debt() ?? 0;
    assert.equal(checkTotals(s.edit(id).draft).ok, false);
    assert.deepEqual(checkTotals(s.edit(id, { charges: { amount: 2000, vat: 19 } }).draft).problems, []);
    s.post(id);
    assert.equal(s.debt() - before, 15280);
  }
  assert.equal(s.db.get('SELECT avg_cost FROM products WHERE id = ?', s.productId)!.avg_cost, 1_200_000);
});

test('charges read on the paper are kept only when they make the totals agree', async t => {
  const s = desk(t);
  const good = await s.newPaper('F-23', { charges: [555, 2000], totals: { ht: 10000, vat: 2280, stamp: null, ttc: 14280 } });
  assert.deepEqual(s.get(good).draft.charges, { amount: 2000, vat: 19 });
  const doubtful = await s.newPaper('F-24', { charges: [555], totals: { ht: 10000, vat: 2280, stamp: null, ttc: 14280 } });
  assert.equal(s.get(doubtful).draft.charges, null);
});

test('a real difference needs a reason, kept in the history when the manager accepts it', async t => {
  const s = desk(t);
  const id = await s.newPaper('F-25', { totals: { ht: 9500, vat: 1805, stamp: null, ttc: 11305 } });
  s.edit(id);
  assert.throws(() => s.post(id), /expliquez l'écart/);
  assert.equal(s.qty(s.productId), 0);
  s.edit(id, { reason: ' Remise au téléphone ' });
  s.post(id);
  assert.deepEqual([s.qty(s.productId), s.debt()], [10000, 11305]);
  assert.match(s.db.get(`SELECT group_concat(detail) AS v FROM audit_log WHERE entity = 'receipt'`)!.v, /Motif : Remise au téléphone/);
});

test('an employee explains a difference, and the manager decides', async t => {
  const s = desk(t);
  const order = saveOrder(s.admin, { id: uid(), supplierId: s.supplierId, note: '', lines: [{ productId: s.productId, unitId: null, qty: 10000, unitCost: 1000 }] });
  setOrderStatus(s.admin, order.id, 'approved');
  const id = await s.newPaper('F-26', { totals: { ht: 9500, vat: 1805, stamp: null, ttc: 11305 } });
  s.edit(id, { orderId: order.id, reason: 'Remise' });
  const { pendingId } = s.post(id, 'receive', s.employee);
  assert.ok(pendingId);
  assert.equal(s.qty(s.productId), 0);
  const [wait] = pendingReceipts(s.admin);
  assert.equal(wait!.total, 11305);
  assert.match(wait!.reasons.join(), /Motif : Remise/);
  decideReceipt(s.admin, pendingId, true);
  assert.deepEqual([s.qty(s.productId), s.debt()], [10000, 11305]);
});

test('the same paper called a delivery note needs the same approval, and so do its charges, its stamp and its VAT', async t => {
  const s = desk(t);
  const order = saveOrder(s.admin, { id: uid(), supplierId: s.supplierId, note: '', lines: [{ productId: s.productId, unitId: null, qty: 100000, unitCost: 1000 }] });
  setOrderStatus(s.admin, order.id, 'approved');
  const totals = { ht: 10000, vat: 1900, stamp: null, ttc: 11900 }, wait = [];
  for (const [patch, line] of [[{ orderId: null }, {}], [{ charges: { amount: 5000, vat: 19 } }, {}], [{ totals: { ...totals, stamp: 900000 } }, {}], [{}, { vat: 100 }], [{ totals: { ...totals, stamp: 1000 } }, {}]] as const) {
    const id = await s.newPaper(`BL-${wait.length}`, { kind: 'delivery' });
    s.edit(id, { orderId: order.id, ...patch }, line);
    wait.push(!!s.post(id, 'receive', s.employee).pendingId);
  }
  assert.deepEqual(wait, [true, true, true, true, false], 'the usual stamp of 1 DT does not wait');
  assert.equal(s.debt(), 12900);
});

test('a reason never replaces a missing number, total or VAT', async t => {
  const s = desk(t);
  for (const [patch, line] of [[{ number: '' }, {}], [{ totals: { ht: 10000, vat: 1900, stamp: null, ttc: null } }, {}], [{}, { vat: null }], [{}, { price: null }]] as const) {
    const id = await s.newPaper(`F-3${s.docs.list(s.admin).length}`);
    s.edit(id, { ...patch, reason: 'Accepté' }, line);
    assert.throws(() => s.post(id));
  }
  assert.equal(s.qty(s.productId), 0);
});

test('with a part of the goods missing, only what arrived is owed', async t => {
  const s = desk(t);
  const id = await s.newPaper('F-40', { totals: { ht: 10000, vat: 1905, stamp: null, ttc: 11905 } });
  s.edit(id, {}, { delivered: 5000 });
  s.post(id);
  assert.equal(s.debt(), 5950);
});

test('a page whose photo is lost can be filled by sending the photo again, and is never left waiting', async t => {
  const s = desk(t);
  const id = await s.newPaper('F-41'), page = s.get(id).pages[0]!;
  rmSync(s.docs.photo(s.admin, page.file));
  assert.throws(() => s.docs.readAgain(s.admin, page.id, {}), /Photo introuvable/);
  assert.equal(s.get(id).pages[0]!.status, 'read');
});

import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { Documents } from '../server/documents.ts';
import type { Ctx, Row } from '../server/db.ts';
import { decideReceipt, listOrders, listSuppliers, saveOrder, setOrderStatus } from '../server/purchases.ts';
import { mergeWords, readPage, type Reading, type Word } from '../server/reading.ts';
import { listDrafts } from '../server/sales.ts';
import { actionsFor, checkTotals, emptyDraft, emptyLine, lineProblem, resembling, type Draft } from '../shared/documents.ts';
import { flatten } from '../shared/photo.ts';
import { DT, uid, world } from './helpers.ts';
import { folder } from './server.ts';

/* Every name, number and price here is invented. */

/** The smallest header a JPEG needs, plus something that makes each photo different. */
const photo = (n: number) => Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0, 100, 0, 80, 1, 1, 0x11, 0, 0xff, 0xd9, n]);
const orders = (ctx: Ctx) => listOrders(ctx) as Row[];
const box = { x0: 0, y0: 0.1, x1: 1, y1: 0.2 };
const read = (over: Partial<Reading> = {}): Reading => ({
  kind: 'delivery', number: 'BL7001', date: '2026-03-14', ttc: false, text: 'FOURNISSEUR\nBL7001', totals: { ht: 73_150, vat: 13_899, stamp: null, ttc: 87_049 },
  lines: [{ ref: 'ZX01', label: 'EVIER MODELE A', qty: 5_000, price: 12_500, amount: 62_500, vat: 19, box }, { ref: 'ZX02', label: 'SIPHON 40 MM', qty: 3_000, price: 3_550, amount: 10_650, vat: 19, box }], ...over,
});
function desk(t: TestContext) {
  const w = world(), dir = folder(t), queue: (Reading | Error)[] = [];
  const docs = new Documents(w.db, dir, async () => { const r = queue.shift()!; if (r instanceof Error) throw r; return r; });
  let n = 0;
  /** Photographs a paper and waits until it is read. */
  const shoot = async (r: Reading | Error, documentId: number | null = null) => {
    queue.push(r);
    const { id } = docs.addPage(w.admin, { id: uid(), documentId, photo: photo(++n), clean: photo(0) });
    await new Promise(done => setImmediate(done));
    return id;
  };
  const edit = (id: number, change: (d: Draft) => void, ctx = w.admin) => { const x = docs.detail(ctx, id); change(x.draft); return docs.save(ctx, id, x.version, x.draft); };
  const confirm = (id: number, action: Parameters<Documents['confirm']>[2]['action'], ctx = w.admin, op = uid()) => docs.confirm(ctx, id, { id: op, version: docs.detail(ctx, id).version, action });
  const debt = () => listSuppliers(w.admin)[0]!.balance;
  return { ...w, dir, docs, shoot, edit, confirm, debt };
}

test('a delivery note becomes one receipt, with what was counted and the VAT of the paper', async t => {
  const { docs, shoot, edit, confirm, product, qty, admin, debt, supplierId } = desk(t);
  const a = product({ units: [{ name: 'boîte', factor: 10_000, price: null, proPrice: null }] }), b = product({ vatRate: 7 });
  const unit = admin.db.get('SELECT id FROM product_units')!.id;
  const id = await shoot(read());
  const { draft } = docs.detail(admin, id);
  assert.deepEqual([draft.kind, draft.number, draft.date, draft.supplierId, draft.lines.length], ['delivery', 'BL7001', '2026-03-14', supplierId, 2], 'the supplier is recognised by its name');
  assert.ok(checkTotals(draft).ok);
  assert.ok(draft.lines.every(l => l.delivered == null && l.productId == null), 'nothing is assumed about what arrived');
  assert.throws(() => confirm(id, 'receive'), /choisissez l'article/);
  edit(id, d => { Object.assign(d.lines[0]!, { productId: a, unitId: unit, delivered: 4_000, locationId: 1 }); Object.assign(d.lines[1]!, { productId: b, delivered: 3_000, locationId: 2 }); });
  assert.equal(qty(a), 0);
  const op = uid(), version = docs.detail(admin, id).version;
  const first = docs.confirm(admin, id, { id: op, version, action: 'receive' });
  assert.deepEqual(docs.confirm(admin, id, { id: op, version, action: 'receive' }), first, 'a second tap changes nothing');
  assert.throws(() => docs.confirm(admin, id, { id: uid(), version, action: 'receive' }), /déjà été traité/);
  assert.deepEqual([qty(a), qty(b)], [40_000, 3_000]);
  // 4 × 12,500 and 3 × 3,550, both with the 19 % printed on the paper, although the second article is at 7 %.
  assert.equal(debt(), Math.round(50_000 * 1.19) + Math.round(10_650 * 1.19));
  assert.match(admin.db.get(`SELECT detail FROM audit_log WHERE action = 'confirm'`)!.detail, /livré 4 sur 5/);
});

test('the next paper of the supplier finds its articles by itself, unless reference and name disagree', async t => {
  const { docs, shoot, edit, confirm, product, admin } = desk(t);
  const a = product({ defaultLocationId: 2 }), b = product();
  const id = await shoot(read());
  edit(id, d => d.lines.forEach((l, i) => Object.assign(l, { productId: [a, b][i], delivered: l.qty, locationId: 1 })));
  confirm(id, 'receive');
  const next = docs.detail(admin, await shoot(read({ number: 'BL7002' })));
  assert.deepEqual(next.draft.lines.map(l => [l.productId, l.locationId, l.delivered]), [[a, 2, null], [b, 1, null]]);
  assert.equal(next.lastCosts[a], 12_500);
  const swapped = read({ number: 'BL7003' });
  swapped.lines[0]!.ref = 'ZX02';
  assert.equal(docs.detail(admin, await shoot(swapped)).draft.lines[0]!.productId, null);
  // The codes of one supplier mean nothing on the paper of another.
  const other = await shoot(read({ number: 'X1', text: 'INCONNU' }));
  assert.ok(docs.detail(admin, other).draft.lines.every(l => l.productId == null));
});

test('a quote never brings goods in: from a supplier it prepares an order, from the shop a customer quote', async t => {
  const { docs, shoot, edit, confirm, product, qty, admin, debt } = desk(t);
  const a = product(), b = product();
  const id = await shoot(read({ kind: 'quote', number: '77' }));
  edit(id, d => d.lines.forEach((l, i) => Object.assign(l, { productId: [a, b][i], delivered: l.qty, locationId: 1 })));
  assert.throws(() => confirm(id, 'receive'), /ne permet pas/);
  confirm(id, 'order');
  assert.deepEqual([orders(admin)[0]!.status, orders(admin)[0]!.total, qty(a), debt()], ['draft', 73_150, 0, 0]);

  admin.db.run(`INSERT OR REPLACE INTO settings VALUES ('phone', '"70 000 333"')`);
  const mine = await shoot(read({ kind: 'quote', number: 'DE12', ttc: true, text: 'MON MAGASIN\nTél: 70 000 333' }));
  assert.equal(docs.detail(admin, mine).draft.own, true);
  assert.throws(() => confirm(mine, 'order'), /ne permet pas/);
  confirm(mine, 'quote');
  const [quote] = listDrafts(admin) as Row[];
  assert.deepEqual([quote!.kind, quote!.total, quote!.cart.map((l: { label: string }) => l.label)], ['quote', 73_150, ['EVIER MODELE A', 'SIPHON 40 MM']]);
  assert.deepEqual([qty(a), debt()], [0, 0]);
});

test('an invoice for goods already received is attached to them and adds nothing', async t => {
  const { docs, shoot, edit, confirm, stockUp, product, qty, admin, debt } = desk(t);
  const a = product(), { id: receiptId } = stockUp(a, 5 * DT, 12_500), before = debt();
  const id = await shoot(read({ kind: 'invoice', number: 'F1' }));
  const seen = edit(id, d => { d.lines[0]!.productId = a; });
  assert.equal(seen.already?.id, receiptId, 'the earlier delivery is pointed out');
  edit(id, d => { d.receiptId = receiptId; });
  assert.deepEqual(actionsFor(docs.detail(admin, id).draft), ['attach']);
  confirm(id, 'attach');
  assert.deepEqual([qty(a), debt()], [5_000, before]);
});

test('a delivery that differs from its order waits, and can be corrected after a refusal', async t => {
  const { docs, shoot, edit, confirm, product, qty, admin, employee, supplierId } = desk(t);
  const a = product(), b = product();
  const order = saveOrder(admin, { id: uid(), supplierId, note: '', lines: [{ productId: a, unitId: null, qty: 5_000, unitCost: 12_500 }] });
  setOrderStatus(admin, order.id, 'approved');
  const id = await shoot(read({ totals: { ht: 73_150, vat: 13_899, stamp: 1_000, ttc: 88_049 } }));
  edit(id, d => { d.orderId = order.id; d.lines.forEach((l, i) => Object.assign(l, { productId: [a, b][i], delivered: l.qty, locationId: 1 })); }, employee);
  const { pendingId } = confirm(id, 'receive', employee);
  assert.ok(pendingId);
  assert.equal(qty(a), 0);
  decideReceipt(admin, pendingId, false);
  docs.reopen(employee, id);
  edit(id, d => { d.lines[1]!.skip = true; }, employee);
  confirm(id, 'receive', employee);
  assert.deepEqual([qty(a), qty(b), orders(admin)[0]!.status], [5_000, 0, 'received']);
  assert.equal(listSuppliers(admin)[0]!.balance, Math.round(62_500 * 1.19) + 1_000, 'the stamp is owed, but is no cost of the goods');
  assert.equal(admin.db.get('SELECT avg_cost FROM products WHERE id = ?', a)!.avg_cost, 12_500_000);
});

test('the same paper, two people, a stopped program and a failed reading lose nothing', async t => {
  const { db, dir, docs, shoot, edit, admin, employee, product, confirm } = desk(t);
  const id = await shoot(read());
  const again = docs.addPage(employee, { id: uid(), documentId: null, photo: photo(1), clean: photo(0) });
  assert.deepEqual(again, { id, known: true });
  const { version, draft } = docs.detail(admin, id);
  docs.save(admin, id, version, draft);
  assert.throws(() => docs.save(employee, id, version, draft), /Quelqu'un d'autre/);

  // A second page adds its lines and does not touch the first.
  await shoot(read({ number: 'AUTRE', lines: [{ ...read().lines[0]!, ref: 'P2' }], totals: { ht: null, vat: null, stamp: null, ttc: null } }), id);
  const two = docs.detail(admin, id);
  assert.deepEqual([two.draft.number, two.draft.lines.map(l => l.ref), two.draft.totals.ttc], ['BL7001', ['ZX01', 'ZX02', 'P2'], 87_049]);

  const bad = await shoot(new Error('moteur arrêté'));
  assert.equal(docs.detail(admin, bad).pages[0]!.status, 'failed');
  const a = product();
  edit(bad, d => { Object.assign(d, { kind: 'delivery', own: false, supplierId: 1, number: 'MAIN' }); d.lines.push({ ...emptyLine(), qty: 1_000, price: 5_000, amount: 5_000, productId: a, delivered: 1_000, locationId: 1 }); });
  confirm(bad, 'receive');

  const files = readdirSync(dir).length;
  docs.dismiss(admin, id);
  assert.equal(readdirSync(dir).length, files - 2, 'a thrown away draft takes its photos with it');
  db.run(`UPDATE document_pages SET status = 'reading' WHERE document_id = ?`, bad);
  new Documents(db, dir, async () => read());
  assert.equal(docs.detail(admin, bad).pages[0]!.status, 'failed', 'a reading cut short is offered again');
});

test('photos show purchase prices, so a role without them sees no document', async t => {
  const { docs, shoot, employee, admin, dir } = desk(t);
  const id = await shoot(read());
  const porter = { ...employee, user: { ...employee.user, permissions: new Set(['stock.receive']) } };
  const { file } = docs.detail(admin, id).pages[0]!;
  assert.ok(existsSync(join(dir, file)));
  for (const go of [() => docs.list(porter), () => docs.detail(porter, id), () => docs.photo(porter, file), () => docs.photo(admin, '../rackwell.db')]) assert.throws(go);
  assert.equal(docs.photo(employee, file), join(dir, file));
  assert.throws(() => docs.addPage(admin, { id: uid(), documentId: null, photo: Buffer.from('<svg/>'), clean: photo(0) }), /pas lisible/);
});

test('the arithmetic points at a wrong figure and never replaces it', () => {
  const line = { ...emptyLine(), qty: 43_000, price: 90_000, amount: 1_170_000 };
  assert.equal(lineProblem(line)?.qty, 13_000);
  assert.equal(lineProblem({ ...line, qty: null })?.qty, 13_000);
  assert.equal(lineProblem({ ...line, qty: 13_000 }), null);
  // 5 × 120,168 is 600,840: the paper rounds from a price with VAT.
  assert.equal(lineProblem({ ...line, qty: 5_000, price: 120_168, amount: 600_841 }), null);
  const d: Draft = { ...emptyDraft(), lines: [{ ...line, qty: 13_000, vat: 19 }], totals: { ht: 1_270_000, vat: 222_300, stamp: null, ttc: 1_439_300 } };
  assert.equal(checkTotals(d).problems.length, 2);
  const p = (name: string) => ({ name, search: name.toLowerCase(), active: true });
  assert.deepEqual(resembling([p('Vis à bois 4x70'), p('Vis à bois 4x40'), p('Marteau')], 'VIS BOIS 4×40 ZN').map(x => x.name), ['Vis à bois 4x40']);
});

/** Lays words out as on a tilted page: rows go down by 5 % towards the right. */
const tilted = (rows: [number, [string, number][]][]) => ({
  width: 2000, height: 2800, baselines: rows.map(([y]) => ({ x0: 100, y0: y + 25, x1: 1900, y1: y + 115 })),
  words: rows.flatMap(([y, ws]) => ws.map(([text, right]): Word => { const x0 = right - text.length * 16; return { text, confidence: 95, x0, x1: right, y0: y + (right - 100) * 0.05, y1: y + 28 + (right - 100) * 0.05 }; })),
});
test('columns are found by what they multiply to, on a tilted page and without titles', () => {
  const rows: [number, [string, number][]][] = [
    [600, [['AB100', 200], ['TUBE', 420], ['16X18', 520], ['15', 1100], ['58,824', 1300], ['70,000', 1500], ['1050,000', 1800]]],
    [660, [['AB200', 200], ['CARRELAGE', 480], ['88', 1100], ['25,210', 1300], ['30,000', 1500], ['2', 1680], ['640,000', 1800]]],
    // The quantity is hidden: it stays empty.
    [720, [['AB300', 200], ['LAVABO', 440], ['100,840', 1300], ['120,000', 1500], ['1440,000', 1800]]],
    [1500, [['Total', 1300], ['TTC', 1380], ['5', 1680], ['130,000', 1800]]],
  ];
  const r = readPage(tilted(rows));
  assert.deepEqual(r.lines.map(l => [l.ref, l.label, l.qty, l.price, l.amount]), [['AB100', 'TUBE 16X18', 15_000, 70_000, 1_050_000], ['AB200', 'CARRELAGE', 88_000, 30_000, 2_640_000], ['AB300', 'LAVABO', null, 120_000, 1_440_000]]);
  assert.deepEqual([r.ttc, r.totals.ttc, r.kind], [true, 5_130_000, null]);
  // The place to look closer is where that quantity should stand: in its column, at the height of its line there.
  const [gap] = r.gaps;
  assert.equal(r.gaps.length, 1);
  assert.ok(gap!.x0 < 1068 && gap!.x1 > 1100 && gap!.x1 < 1200 && gap!.y0 < 770 && gap!.y1 > 798, JSON.stringify(gap));
  assert.deepEqual(readPage({ width: 2000, height: 2800, words: [], baselines: [] }).lines, []);
});
test('on curled paper, whose short lines look level, each article still gets its own figures', () => {
  const page = tilted([
    [600, [['EV10', 200], ['EVIER', 440], ['5,00', 1100], ['180,500', 1400], ['902,500', 1800]]],
    [645, [['EV20', 200], ['SIPHON', 440], ['4,00', 1100], ['17,250', 1400], ['69,000', 1800]]],
    [690, [['EV30', 200], ['COLONNE', 440], ['2,00', 1100], ['105,040', 1400], ['210,080', 1800]]],
  ]);
  const r = readPage({ ...page, baselines: page.baselines.map(b => ({ ...b, y1: b.y0 })) });
  assert.deepEqual(r.lines.map(l => [l.ref, l.label, l.qty, l.price, l.amount]), [['EV10', 'EVIER', 5_000, 180_500, 902_500], ['EV20', 'SIPHON', 4_000, 17_250, 69_000], ['EV30', 'COLONNE', 2_000, 105_040, 210_080]]);
});
test('a figure that the reader doubts is used only when it is proven', () => {
  const page = tilted([
    [600, [['EV10', 200], ['EVIER', 440], ['5,00', 1100], ['180,500', 1400], ['902,500', 1800]]],
    [660, [['EV20', 200], ['SIPHON', 440], ['4,00', 1100], ['17,250', 1400], ['69,000', 1800]]],
    [1500, [['Total', 1300], ['HT', 1380], ['971,500', 1800]]], [1560, [['Total', 1300], ['TVA', 1380], ['184,585', 1800]]], [1620, [['Total', 1300], ['TTC', 1380], ['1156,085', 1800]]],
  ]);
  const doubt = (text: string, becomes = text) => ({ ...page, words: page.words.map(w => (w.text === text ? { ...w, text: becomes, confidence: 0 } : w)) });
  assert.equal(readPage(doubt('971,500')).totals.ht, 971_500);
  assert.equal(readPage(doubt('971,500', '977,500')).totals.ht, null);
  assert.equal(readPage(doubt('4,00')).lines[1]!.qty, 4_000);
  assert.equal(readPage(doubt('4,00', '9,00')).lines[1]!.qty, null);
});
test('a comma that was not seen does not make a price a thousand times higher', () => {
  const rows = (price: string, amount: string): Parameters<typeof tilted>[0] => [
    [600, [['EV10', 200], ['EVIER', 440], ['5', 1100], ['180,500', 1400], ['902,500', 1800]]],
    [660, [['EV20', 200], ['SIPHON', 440], ['1', 1100], [price, 1400], [amount, 1800]]],
  ];
  for (const [p, a] of [['17250', '17250'], ['17,250', '17250'], ['17250', '17,250']] as const) assert.deepEqual(readPage(tilted(rows(p, a))).lines.map(l => [l.price, l.amount])[1], [17_250, 17_250]);
});
test('two readings of a page complete each other, and shadows disappear', () => {
  const w = (text: string, confidence: number, x0: number, x1: number): Word => ({ text, confidence, x0, x1, y0: 0, y1: 20 });
  assert.deepEqual(mergeWords([w('ENCA', 80, 0, 40), w('STRABLE', 80, 42, 110), w('5,00', 90, 200, 240)], [w('ENCASTRABLE', 85, 0, 110), w('8,00', 60, 200, 240), w('19', 90, 300, 320)]).map(x => x.text), ['5,00', 'ENCASTRABLE', '19']);
  const gray = new Uint8Array(200 * 100).map((_, i) => (i % 200 < 100 ? 90 : 230));
  const flat = flatten(gray, 200, 100);
  assert.ok(Math.abs(flat[50 * 200 + 30]! - flat[50 * 200 + 170]!) < 5);
});

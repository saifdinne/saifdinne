import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listProducts } from '../server/catalog.ts';
import { correct, listSpending, type Correction } from '../server/corrections.ts';
import { clock, today, type Ctx } from '../server/db.ts';
import * as money from '../server/money.ts';
import { paySupplier, receive, supplierDetail } from '../server/purchases.ts';
import { home, report } from '../server/reports.ts';
import { createReturn, createSale, saleDetail } from '../server/sales.ts';
import { DT, uid, world } from './helpers.ts';

const code = (c: string) => (e: any) => e.code === c;

function books() {
  const w = world();
  const fix = (kind: Correction['kind'], target: number, amount: number, ctx: Ctx = w.admin, id = uid()) => correct(ctx, { id, kind, target, amount, reason: 'Zéro en trop' });
  const owes = (id: number) => money.customerBalance(w.admin, id);
  const lastEntry = () => w.db.get('SELECT MAX(id) AS id FROM ledger')!.id as number;
  const debt = (amount: number) => {
    const id = w.customer(10_000 * DT);
    createSale(w.admin, w.sale(w.product({ price: amount }), DT, amount, { customerId: id, payments: [] }));
    return id;
  };
  const pay = (customerId: number, amount: number, method: money.Method = 'cash', ctx: Ctx = w.employee) => { money.customerPayment(ctx, { id: uid(), customerId, method, amount, reference: '12', dueDate: null }); return lastEntry(); };
  return { ...w, fix, owes, debt, pay, lastEntry };
}

test('a customer payment typed ten times too high is corrected on the account, in the payments and in the closed till', () => {
  const w = books(), c = w.debt(1000 * DT), entry = w.pay(c, 500 * DT);
  // The drawer held 50 DT, so the closing showed 450 DT missing.
  assert.equal(money.closeCash(w.employee, 150 * DT, '').difference, -450 * DT);
  assert.throws(() => w.fix('entry', entry, 50 * DT, w.employee), code('forbidden'));

  const once = uid();
  w.fix('entry', entry, 50 * DT, w.admin, once);
  w.fix('entry', entry, 50 * DT, w.admin, once); // the answer was lost and the request came twice
  assert.equal(w.owes(c), 950 * DT);
  assert.deepEqual(money.customerDetail(w.admin, c).entries.map(e => [e.type, e.amount, e.current]), [['correction', 450 * DT, null], ['payment', -500 * DT, 50 * DT], ['sale', 1000 * DT, null]]);
  assert.equal(report(w.admin, today(), today()).payments.find(p => p.method === 'cash')!.total, 50 * DT);
  const [closed] = money.cashState(w.employee).history;
  assert.deepEqual([closed!.expected, closed!.counted], [150 * DT, 150 * DT]);
  const line = w.db.get(`SELECT user_id, detail FROM audit_log WHERE action = 'correct'`)!;
  assert.equal(line.user_id, w.admin.user.id);
  assert.match(line.detail, /500,000.*50,000.*Zéro en trop/);

  assert.throws(() => w.fix('entry', entry, 50 * DT), /déjà enregistré/);
  assert.throws(() => w.fix('entry', entry, 1001 * DT), /dépasse/);
  w.fix('entry', entry, 80 * DT); // corrected again
  assert.equal(w.owes(c), 920 * DT);
  w.fix('entry', entry, 0); // never happened
  assert.equal(w.owes(c), 1000 * DT);
  assert.equal(money.cashState(w.employee).history[0]!.expected, 100 * DT);
  assert.deepEqual(report(w.admin, today(), today()).payments, []);
  assert.throws(() => w.fix('entry', entry, 10 * DT), code('done'));
});

test('correcting a payment while the till is open changes what is expected at the closing', () => {
  const w = books(), c = w.debt(1000 * DT);
  w.fix('entry', w.pay(c, 500 * DT), 50 * DT);
  assert.equal(money.closeCash(w.employee, 150 * DT, '').difference, 0);
});

test('a cancelled payment no longer allows a cash refund', () => {
  const w = books(), c = w.debt(100 * DT), entry = w.pay(c, 100 * DT);
  const sale = w.db.get('SELECT id FROM sales')!.id as string;
  w.fix('entry', entry, 0);
  assert.throws(() => createReturn(w.admin, { id: uid(), saleId: sale, refund: 'cash', lines: [{ saleLineId: saleDetail(w.admin, sale).lines[0]!.id, qty: DT, restock: true }] }), code('not_paid'));
});

test('a cheque: the pending payment follows, and an unpaid one is not corrected twice', () => {
  const w = books(), c = w.debt(1000 * DT), entry = w.pay(c, 300 * DT, 'cheque');
  w.pay(c, 300 * DT, 'cheque', w.admin);
  w.fix('entry', entry, 30 * DT);
  assert.deepEqual(money.pendingPayments(w.admin).map(p => p.amount).sort((a, b) => a - b), [30 * DT, 300 * DT]);
  money.settlePayment(w.admin, money.pendingPayments(w.admin).find(p => p.amount === 30 * DT)!.id as number, false);
  assert.throws(() => w.fix('entry', entry, 0), code('done'));
  assert.equal(w.owes(c), 700 * DT);
});

test('supplier: opening balance, payment from the till and the debt of a delivery', () => {
  const w = books(), p = w.product();
  const owed = () => home(w.admin) as ReturnType<typeof home> & { payables: number };
  receive(w.admin, { id: uid(), supplierId: w.supplierId, orderId: null, docNumber: 'F1', extraCost: 5000 * DT, lines: [{ productId: p, unitId: null, qty: 100 * DT, unitCost: DT, locationId: 1 }] });
  const delivery = w.lastEntry();
  w.fix('entry', delivery, 124 * DT);
  assert.equal(owed().payables, 124 * DT);
  assert.equal(w.db.get('SELECT total FROM receipts')!.total, 124 * DT, 'an invoice that comes later is compared with the right amount');
  assert.equal(w.qty(p), 100 * DT);

  paySupplier(w.admin, { id: uid(), supplierId: w.supplierId, method: 'cash', amount: 60 * DT, reference: '', dueDate: null, fromTill: true });
  w.fix('entry', w.lastEntry(), 6 * DT);
  assert.equal(owed().payables, 118 * DT);
  assert.equal(money.closeCash(w.admin, 94 * DT, '').difference, 0);
  assert.equal(supplierDetail(w.admin, w.supplierId).entries.length, 4);

  const customer = money.saveCustomer(w.admin, { name: 'Ancien', phone: '', address: '', taxId: '', kind: 'individual', creditLimit: 0, note: '', active: true, opening: 900 * DT }).id;
  w.fix('entry', w.lastEntry(), 90 * DT);
  assert.equal(w.owes(customer), 90 * DT);
});

test('an expense and a withdrawal typed wrong are corrected in the report and in the till', () => {
  const w = books();
  const out = (category: string, amount: number, fromTill = true) => money.addExpense(w.admin, { id: uid(), category, amount, note: '', fromTill });
  out('Transport', 90 * DT); out('Loyer', 800 * DT, false); out('Retrait du propriétaire', 70 * DT);
  const list = () => listSpending(w.admin, today(), today());
  const find = (label: string) => list().find(x => x.label === label)!;
  w.fix('expense', find('Transport').id, 9 * DT);
  w.fix('expense', find('Transport').id, 8 * DT);
  w.fix('expense', find('Loyer').id, 0);
  w.fix('withdrawal', find('Retrait du propriétaire').id, 7 * DT);
  assert.deepEqual(list().map(x => [x.label, x.amount]).sort(), [['Retrait du propriétaire', 7 * DT], ['Transport', 8 * DT]]);
  assert.deepEqual(report(w.admin, today(), today()).expenses.map(e => [e.category, e.total]), [['Transport', 8 * DT]]);
  w.fix('withdrawal', find('Retrait du propriétaire').id, 0);
  assert.equal(money.closeCash(w.admin, 92 * DT, '').difference, 0);
  assert.throws(() => listSpending(w.employee, today(), today()), code('forbidden'));
});

test('two payments of the same person: the right one is corrected, whatever came before', () => {
  const w = books(), c = w.debt(1000 * DT), real = clock.now;
  try {
    clock.now = () => real() - 3600_000;
    const early = w.pay(c, 100 * DT);
    clock.now = real;
    w.pay(c, 100 * DT);
    w.fix('entry', early, 10 * DT);
  } finally { clock.now = real; }
  assert.deepEqual(w.db.all('SELECT amount FROM payments WHERE sale_id IS NULL ORDER BY id').map(p => p.amount), [10 * DT, 100 * DT]);
});

test('an average cost spoiled by a wrong price is set right, and past sales keep theirs', () => {
  const w = books(), p = w.product();
  w.stockUp(p, 10 * DT, 11 * DT);
  createSale(w.admin, w.sale(p, DT, 2 * DT));
  w.fix('cost', p, 1100);
  assert.equal(listProducts(w.admin, [p])[0]!.avgCost, 1_100_000);
  assert.equal(w.db.get('SELECT unit_cost FROM sale_lines')!.unit_cost, 11_000_000);
  assert.throws(() => w.fix('cost', p, DT, w.employee), code('forbidden'));
});

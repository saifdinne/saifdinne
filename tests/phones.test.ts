import assert from 'node:assert/strict';
import { statSync, writeFileSync } from 'node:fs';
import { request } from 'node:https';
import { join } from 'node:path';
import { test } from 'node:test';
import { certificate } from '../server/https.ts';
import { PrintQueue } from '../server/printing.ts';
import { createSale } from '../server/sales.ts';
import { DT, world } from './helpers.ts';
import { folder, freePort, start } from './server.ts';

test('the same shop answers on https, and says where to find it', async t => {
  const dir = folder(t), port = await freePort(), securePort = await freePort();
  const server = await start(t, dir, port, securePort);
  assert.equal((await server.get('/me')).securePort, securePort);
  const ca = await certificate(join(dir, 'https.pem'));
  // Checks the certificate instead of ignoring it: a browser refuses to continue when it is malformed.
  const status = await new Promise((done, failed) => { request({ host: '127.0.0.1', port: securePort, path: '/api/health', ca }, r => { r.resume(); done(r.statusCode); }).on('error', failed).end(); });
  assert.equal(status, 200);
});

test('the certificate is kept between starts, private, and replaced when damaged', async t => {
  const file = join(folder(t), 'https.pem');
  const first = await certificate(file);
  assert.equal(await certificate(file), first);
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600);
  writeFileSync(file, 'x');
  assert.match(await certificate(file), /BEGIN PRIVATE KEY[^]*BEGIN CERTIFICATE/);
});

test('each document goes once to a page that prints this paper', async () => {
  const w = world(), p = w.product();
  const sale = createSale(w.employee, w.sale(p, DT, 2 * DT)).id;
  const invoice = createSale(w.employee, w.sale(p, DT, 2 * DT, { docType: 'invoice', customerId: w.customer() })).id;
  const queue = new PrintQueue();
  const stay = () => {};
  assert.throws(() => queue.add(w.employee, 'inconnue', 'ticket'), /introuvable/);
  assert.throws(() => queue.add(w.employee, sale, 'invoice'), /pas de facture/);

  assert.deepEqual(queue.add(w.employee, sale, 'ticket'), { ready: false });
  assert.equal(await queue.next(w.admin, ['invoice'], stay, 1), null);
  assert.equal((await queue.next(w.admin, ['ticket'], stay, 1))?.saleId, sale);
  assert.equal(await queue.next(w.admin, ['ticket'], stay, 1), null);

  const tickets = queue.next(w.admin, ['ticket'], stay, 1000), invoices = queue.next(w.admin, ['invoice'], stay, 1000);
  assert.deepEqual(queue.add(w.employee, invoice, 'invoice'), { ready: true });
  assert.deepEqual(await invoices, { saleId: invoice, paper: 'invoice', by: 'employe' });
  queue.stop();
  assert.equal(await tickets, null);

  // A page that was closed must not swallow the next ticket.
  let leave = () => {};
  const closed = queue.next(w.admin, ['ticket'], stop => { leave = stop; }, 1000);
  leave();
  assert.equal(await closed, null);
  queue.add(w.employee, sale, 'ticket');
  assert.equal((await queue.next(w.admin, ['ticket'], stay, 1))?.saleId, sale);
});

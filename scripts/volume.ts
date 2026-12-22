/**
 * Builds a large invented database and times the requests the shop makes all day. Fails when one is over its limit.
 *   node scripts/volume.ts          10,000 articles and one year of 200 sales a day (a few seconds, used by CI)
 *   node scripts/volume.ts 1825     the same with five years
 */
import { closeSync, fsyncSync, mkdtempSync, openSync, rmSync, statSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../server/app.ts';
import { Db } from '../server/db.ts';

const PRODUCTS = 10_000, DAYS = Number(process.argv[2] ?? 365), SALES_PER_DAY = 200, CUSTOMERS = 500;
const dir = mkdtempSync(join(tmpdir(), 'rackwell-volume-'));
const db = new Db(join(dir, 'volume.db'));
const app = buildApp(db, { dist: '/nonexistent' });
let slow = 0;
try {
  const setup = await app.inject({ method: 'POST', url: '/api/setup', payload: { name: 'Volume', username: 'volume', password: 'motdepasse', shopName: 'Volume' } });
  const cookie = String(setup.headers['set-cookie']).split(';')[0]!;
  const start = Date.now() - DAYS * 864e5;
  db.raw.pragma('synchronous = OFF'); // filling only: this data is thrown away
  db.tx(() => {
    for (let i = 1; i <= PRODUCTS; i++) {
      db.run(`INSERT INTO products (id, sku, name, search, base_unit, price, avg_cost, min_stock, max_stock, created_at) VALUES (?,?,?,?,'pièce',2000,1000000,5000,50000,?)`,
        i, `V${i}`, `Article de volume numéro ${i}`, `v${i} article de volume numero ${i}`, new Date(start).toISOString());
      db.run('INSERT INTO barcodes VALUES (?,?,NULL)', `299${String(i).padStart(10, '0')}`, i);
      db.run(`INSERT INTO stock_movements (at, product_id, location_id, qty, type, unit_cost, user_id) VALUES (?,?,1,100000000,'opening',1000000,1)`, new Date(start).toISOString(), i);
    }
    for (let i = 1; i <= CUSTOMERS; i++) db.run(`INSERT INTO customers (id, name, kind, credit_limit, created_at) VALUES (?,?,'pro',1000000000,'2026-01-01')`, i, `Client ${i}`);
    let n = 0;
    for (let d = 0; d < DAYS; d++) for (let s = 0; s < SALES_PER_DAY; s++) {
      const at = new Date(start + d * 864e5 + s * 120_000).toISOString(), id = `volume-${++n}`, credit = n % 5 === 0;
      db.run('INSERT INTO sales (id, number, doc_type, at, customer_id, total, credit, user_id) VALUES (?,?,?,?,?,6000,?,1)', id, `V-${n}`, 'ticket', at, credit ? 1 + (n % CUSTOMERS) : null, credit ? 6000 : 0);
      for (let l = 0; l < 3; l++) {
        const p = 1 + ((n * 7919 + l * 31) % PRODUCTS);
        db.run(`INSERT INTO sale_lines (sale_id, product_id, label, unit_name, factor, qty, list_price, unit_price, total, vat_rate, unit_cost) VALUES (?,?,'Article','pièce',1000,1000,2000,2000,2000,19,1000000)`, id, p);
        db.run(`INSERT INTO stock_movements (at, product_id, location_id, qty, type, ref, unit_cost, user_id) VALUES (?,?,1,-1000,'sale',?,1000000,1)`, at, p, `V-${n}`);
      }
      if (credit) db.run(`INSERT INTO ledger (at, customer_id, type, amount, ref, user_id) VALUES (?,?,'sale',6000,?,1)`, at, 1 + (n % CUSTOMERS), `V-${n}`);
      else db.run(`INSERT INTO payments (at, direction, sale_id, method, amount, status, user_id) VALUES (?,'in',?,'cash',6000,'done',1)`, at, id);
      db.run(`INSERT INTO audit_log (at, user_id, action, entity, entity_id) VALUES (?,1,'create','sale',?)`, at, id);
    }
  });
  db.raw.pragma('synchronous = FULL');
  // Everything above must be on the disk first, or the first sales wait for it.
  db.raw.pragma('wal_checkpoint(TRUNCATE)');
  const probe = openSync(join(dir, 'volume.db'), 'r+');
  fsyncSync(probe);
  closeSync(probe);
  const size = Math.round(statSync(join(dir, 'volume.db')).size / 1e6);
  console.log(`${PRODUCTS} articles, ${DAYS * SALES_PER_DAY} ventes, base de ${size} Mo`);

  const day = (ago: number) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10);
  /** Middle time of several calls; the limit leaves room for a slower machine. */
  async function time(label: string, limit: number, url: string, body?: () => object) {
    const times: number[] = [];
    let bytes = 0;
    for (let i = 0; i < 7; i++) {
      const t = performance.now();
      const r = await app.inject({ method: body ? 'POST' : 'GET', url: `/api${url}`, payload: body?.(), headers: { cookie } });
      times.push(performance.now() - t);
      if (r.statusCode !== 200) throw new Error(`${url}: ${r.statusCode} ${r.body}`);
      bytes = r.rawPayload.length;
    }
    const ms = times.sort((a, b) => a - b)[3]!;
    if (ms > limit) slow++;
    console.log(`${ms > limit ? 'LENT' : 'ok  '} ${label.padEnd(28)} ${ms.toFixed(1).padStart(8)} ms  (limite ${limit})  ${(bytes / 1024).toFixed(0)} Ko`);
  }
  /** What the disk alone takes to keep a small write. A sale waits for it, and shared machines differ a lot. */
  function diskTime() {
    const file = openSync(join(dir, 'disk'), 'w'), times: number[] = [];
    for (let i = 0; i < 7; i++) { const t = performance.now(); writeSync(file, Buffer.alloc(32_768)); fsyncSync(file); times.push(performance.now() - t); }
    closeSync(file);
    return times.sort((a, b) => a - b)[3]!;
  }
  await app.inject({ method: 'POST', url: '/api/cash/open', payload: { opening: 0 }, headers: { cookie } });
  let op = 0;
  const disk = diskTime();
  console.log(`     disque seul ${disk.toFixed(1)} ms`);
  await time('vente', Math.round(50 + 2 * disk), '/sales', () => ({ id: `volume-op-${++op}`, docType: 'ticket', customerId: null, lines: [{ productId: 1 + op, qty: 1000, unitPrice: 2000 }], payments: [{ method: 'cash', amount: 2000 }] }));
  await time('tous les articles', 600, '/products');
  const tag: string = (await app.inject({ url: '/api/products/changes', headers: { cookie } })).json().tag;
  await time('articles modifiés', 20, `/products/changes?since=${tag.replace(/\d+$/, (n: string) => String(Number(n) - 5))}`);
  await time('clients', 200, '/customers');
  await time('accueil', 100, '/home');
  await time('ventes du jour', 100, `/sales?from=${day(0)}&to=${day(0)}`);
  await time('réapprovisionnement', 500, '/replenishment');
  await time('rapport du mois', 500, `/reports?from=${day(30)}&to=${day(0)}`);
  await time("historique d'un article", 100, '/products/1/history');
} finally {
  await app.close();
  db.raw.close();
  rmSync(dir, { recursive: true, force: true });
}
if (slow) process.exit(1);

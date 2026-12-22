/** The built application in a real browser: run `npm run build` first. */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { after, before, describe, test, type TestContext } from 'node:test';
import { chromium, type Browser, type Page } from 'playwright';
import { folder, freePort, start } from '../server.ts';

let browser: Browser;
before(async () => {
  assert.ok(existsSync('dist/index.html'), 'Run npm run build first.');
  browser = await chromium.launch();
});
after(() => browser?.close());

const account = { username: 'patron', password: 'motdepasse' };
/** A shop with one article, an open till, and the counter on screen. */
async function shop(t: TestContext, viewport = { width: 1280, height: 800 }) {
  const dir = folder(t), port = await freePort();
  const server = await start(t, dir, port);
  const context = await browser.newContext({ viewport, locale: 'fr-FR' });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async () => {
    if (!t.passed) { mkdirSync('test-results', { recursive: true }); await page.screenshot({ path: `test-results/${t.name.replace(/\W+/g, '-')}.png` }).catch(() => {}); }
    await context.close();
  });
  await page.goto(`http://localhost:${port}/`);
  await page.getByLabel('Nom du magasin').fill('Quincaillerie Test');
  await page.getByLabel('Votre nom').fill('Patron');
  await page.getByLabel('Identifiant').fill(account.username);
  await page.getByLabel('Mot de passe').fill(account.password);
  await page.getByRole('button', { name: 'Créer le compte' }).click();
  await page.getByRole('heading', { name: 'Bonjour Patron' }).waitFor();
  await server.post('/login', account);
  await server.post('/products', { name: 'Marteau', baseUnit: 'pièce', price: 18_500, vatRate: 19, minStock: 0, maxStock: 0, units: [], barcodes: [{ code: '6191234567890' }] });
  await server.post('/cash/open', { opening: 0 });
  await page.goto(`http://localhost:${port}/vente`);
  return { dir, port, server, page, errors };
}
async function sell(page: Page) {
  // What a barcode scanner does: types the code, then Enter.
  await page.keyboard.type('6191234567890');
  await page.keyboard.press('Enter');
  await page.keyboard.press('F9');
  await page.getByRole('button', { name: 'Valider le paiement' }).click();
}
const sales = async (server: Awaited<ReturnType<typeof start>>) => (await server.get('/sales')) as { offline: number; total: number }[];

describe('shop', { concurrency: 3 }, () => {
test('scan, pay, and the stock on screen follows without loading the page again', async t => {
  const { page, server, errors } = await shop(t);
  await page.getByText('Stock épuisé').waitFor();
  await sell(page);
  await page.getByRole('heading', { name: 'Vente enregistrée' }).waitFor();
  await page.getByRole('button', { name: 'Client suivant' }).click();
  assert.deepEqual((await sales(server)).map(s => [s.total, s.offline]), [[18_500, 0]]);
  // A delivery made on another device shows here after the next change.
  await server.post('/suppliers', { name: 'Fournisseur' });
  await server.post('/receipts', { id: 'livraison-1', supplierId: 1, lines: [{ productId: 1, unitId: null, qty: 11_000, unitCost: 10_000, locationId: 1 }] });
  await sell(page);
  await page.getByRole('button', { name: 'Client suivant' }).click();
  await page.locator('.results').getByText('9 pièces').waitFor();
  assert.deepEqual(errors, []);
});

test('the counter keeps selling while the main PC is off, even after the page is loaded again', async t => {
  const { page, server, port, dir, errors } = await shop(t);
  await page.locator('.results').getByText('Marteau').waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.locator('.results').getByText('Marteau').waitFor();
  await server.kill();
  await sell(page);
  await page.getByRole('heading', { name: 'Vente gardée sur cet appareil' }).waitFor();
  await page.reload();
  await page.locator('.results').getByText('Marteau').waitFor();
  await sell(page);
  await page.getByRole('heading', { name: 'Vente gardée sur cet appareil' }).waitFor();
  await page.getByRole('button', { name: 'Client suivant' }).click();
  await page.getByText("2 ventes en attente d'envoi").waitFor();

  const again = await start(t, dir, port);
  await page.getByText("en attente d'envoi").waitFor({ state: 'detached', timeout: 30_000 });
  await again.post('/login', account);
  assert.deepEqual((await sales(again)).map(s => [s.total, s.offline]), [[18_500, 1], [18_500, 1]]);
  assert.deepEqual(errors, []);
});

test('every screen opens on a phone without an error or sideways scrolling', async t => {
  const { page, port, errors } = await shop(t, { width: 390, height: 844 });
  for (const path of ['/', '/vente', '/caisse', '/ventes', '/articles', '/articles/1', '/articles/import', '/achats', '/stock', '/plan', '/clients', '/rapports', '/reglages']) {
    await page.goto(`http://localhost:${port}${path}`, { waitUntil: 'networkidle' });
    assert.ok(await page.locator('main').innerText(), path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `${path} is ${overflow}px too wide`);
  }
  assert.deepEqual(errors, []);
});
});

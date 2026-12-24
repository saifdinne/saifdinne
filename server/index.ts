import { mkdirSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { buildApp } from './app.ts';
import { Backups, paths, photosOf } from './backup.ts';
import { Db, now } from './db.ts';

const where = paths();
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '0.0.0.0';

// An update can change the database. Keep the state from before it, so the update can be undone.
const db = new Db(where.file, (raw, version) => {
  mkdirSync(where.dir, { recursive: true });
  raw.prepare('VACUUM INTO ?').run(join(where.dir, `avant-mise-a-jour-v${version}-${now().replace(/\D/g, '').slice(0, 14)}.db`));
});
const backups = new Backups(where);
const app = buildApp(db, { backups, photos: photosOf(where.file) });

let closing = false;
async function close(code: number) {
  if (closing) return;
  closing = true;
  setTimeout(() => process.exit(code), 5000).unref();
  await app.close();
  db.raw.close();
  process.exit(code);
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => close(0));

try { await app.listen({ port, host }); } catch (e) {
  if ((e as { code?: string }).code === 'EADDRINUSE') console.error(`Le port ${port} est déjà utilisé. Rackwell est peut-être déjà ouvert sur ce poste.`);
  else console.error(now(), e);
  process.exit(1);
}
console.log(`Rackwell est prêt : http://localhost:${port}`);
if (host === '0.0.0.0') for (const list of Object.values(networkInterfaces())) for (const n of list ?? [])
  if (n.family === 'IPv4' && !n.internal) console.log(`  depuis un autre appareil du réseau : http://${n.address}:${port}`);

// Failures are logged and shown to the administrator by Backups itself.
const backup = () => backups.run().catch(() => {});
await backup();
setInterval(backup, 3600_000).unref();

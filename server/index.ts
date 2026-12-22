import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { join, resolve } from 'node:path';
import { buildApp } from './app.ts';
import { Db, today } from './db.ts';

const file = resolve(process.env.RACKWELL_DB ?? 'data/rackwell.db');
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '0.0.0.0';
const backups = resolve(process.env.RACKWELL_BACKUPS ?? join(file, '..', 'backups'));
const KEEP = 30;

const db = new Db(file);

/** One file per day, the last 30 kept. Copying a live SQLite file by hand is not safe; this is. */
async function backup() {
  mkdirSync(backups, { recursive: true });
  const target = join(backups, `rackwell-${today()}.db`);
  await db.raw.backup(target);
  const files = readdirSync(backups).filter(f => /^rackwell-\d{4}-\d\d-\d\d\.db$/.test(f)).sort();
  for (const old of files.slice(0, -KEEP)) rmSync(join(backups, old));
  return target;
}
const quietBackup = () => backup().catch(e => console.error('La sauvegarde a échoué :', e));

const app = buildApp(db, { backupFile: backup });
await app.listen({ port, host });
await quietBackup();
setInterval(quietBackup, 3600_000).unref();

console.log(`Rackwell est prêt : http://localhost:${port}`);
if (host === '0.0.0.0') for (const list of Object.values(networkInterfaces())) for (const n of list ?? [])
  if (n.family === 'IPv4' && !n.internal) console.log(`  depuis un autre appareil du réseau : http://${n.address}:${port}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, async () => { await app.close(); db.raw.close(); process.exit(0); });

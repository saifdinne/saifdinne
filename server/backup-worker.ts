/** Copies one database to a new file and checks the copy, away from the thread that serves the till. */
import { closeSync, fsyncSync, openSync, renameSync, rmSync } from 'node:fs';
import { workerData } from 'node:worker_threads';
import Database from 'better-sqlite3';

const { source, target } = workerData as { source: string; target: string };
const partial = `${target}.partiel`;
rmSync(partial, { force: true });
try {
  const from = new Database(source, { readonly: true, fileMustExist: true });
  // A consistent picture of the database, even while sales are being written.
  try { from.prepare('VACUUM INTO ?').run(partial); } finally { from.close(); }
  const copy = new Database(partial, { readonly: true });
  try {
    if (copy.pragma('quick_check', { simple: true }) !== 'ok') throw new Error('La copie est illisible.');
    if (!copy.prepare(`SELECT 1 FROM sqlite_schema WHERE name = 'stock_movements'`).get()) throw new Error("Ce fichier n'est pas une base Rackwell.");
  } finally { copy.close(); }
  const fd = openSync(partial, 'r+');
  try { fsyncSync(fd); } finally { closeSync(fd); }
  // The previous copy stays in place until this one is complete and checked.
  renameSync(partial, target);
} finally { rmSync(partial, { force: true }); }

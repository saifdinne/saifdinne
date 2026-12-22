import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { ALL_PERMISSIONS, EMPLOYEE_PERMISSIONS } from '../shared/permissions.ts';
import { migrations } from './schema.ts';

export type Row = Record<string, any>;

export class Db {
  raw: Database.Database;
  private cache = new Map<string, Database.Statement>();

  constructor(file: string, beforeUpdate?: (raw: Database.Database, version: number) => void) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    this.raw = new Database(file);
    this.raw.pragma('journal_mode = WAL');
    this.raw.pragma('synchronous = FULL'); // a finished sale must survive a power cut
    this.raw.pragma('foreign_keys = ON');
    this.raw.pragma('busy_timeout = 5000');
    this.migrate(beforeUpdate);
  }

  private migrate(beforeUpdate?: (raw: Database.Database, version: number) => void) {
    const done = this.raw.pragma('user_version', { simple: true }) as number;
    if (done > migrations.length) throw new Error('Cette base vient d\'une version plus récente de Rackwell.');
    if (done > 0 && done < migrations.length) beforeUpdate?.(this.raw, done);
    migrations.slice(done).forEach((sql, i) => {
      this.raw.transaction(() => {
        this.raw.exec(sql);
        this.raw.pragma(`user_version = ${done + i + 1}`);
      })();
    });
    if (!this.get('SELECT 1 FROM roles')) {
      this.run('INSERT INTO roles (name, permissions, locked) VALUES (?, ?, 1)', 'Administrateur', JSON.stringify(ALL_PERMISSIONS));
      this.run('INSERT INTO roles (name, permissions) VALUES (?, ?)', 'Employé', JSON.stringify(EMPLOYEE_PERMISSIONS));
    }
  }

  private stmt(sql: string) {
    let s = this.cache.get(sql);
    if (!s) this.cache.set(sql, (s = this.raw.prepare(sql)));
    return s;
  }
  get<T = Row>(sql: string, ...args: unknown[]) { return this.stmt(sql).get(...args) as T | undefined; }
  all<T = Row>(sql: string, ...args: unknown[]) { return this.stmt(sql).all(...args) as T[]; }
  run(sql: string, ...args: unknown[]) { return this.stmt(sql).run(...args); }
  insert(sql: string, ...args: unknown[]) { return Number(this.run(sql, ...args).lastInsertRowid); }
  /** Runs everything or nothing. The write lock is taken first, so checks inside cannot go stale. */
  tx<T>(fn: () => T): T { return this.raw.transaction(fn).immediate(); }
}

export class AppError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const fail = (message: string, code = 'invalid', status = 400): never => { throw new AppError(status, code, message); };

/** Replaced only by the demo, to spread example sales over past weeks. */
export const clock = { now: () => Date.now() };
export const now = () => new Date(clock.now()).toISOString();
/** Tunisia is UTC+1 all year. Use this to group timestamps by local day. */
export const LOCAL_DAY = (col: string) => `date(${col}, '+1 hour')`;
/** The instant a local day starts. Comparing `at` with it, instead of LOCAL_DAY(at), lets SQLite use the index. */
export const dayStart = (day: string, plusDays = 0) => new Date(Date.parse(day) - 3600_000 + plusDays * 864e5).toISOString();
export const today = () => new Date(clock.now() + 3600_000).toISOString().slice(0, 10);

export interface Ctx { db: Db; user: { id: number; name: string; permissions: Set<string> } }

export const can = (ctx: Ctx, permission: string) => ctx.user.permissions.has(permission);
export const need = (ctx: Ctx, permission: string) => {
  if (!can(ctx, permission)) fail("Vous n'avez pas l'autorisation pour cette action.", 'forbidden', 403);
};

export function audit(ctx: Ctx, action: string, entity: string, id: unknown, detail?: unknown, review = false) {
  ctx.db.run('INSERT INTO audit_log (at, user_id, action, entity, entity_id, detail, review) VALUES (?,?,?,?,?,?,?)',
    now(), ctx.user.id, action, entity, id == null ? null : String(id), detail === undefined ? null : JSON.stringify(detail), review ? 1 : 0);
}

export function nextNumber(db: Db, prefix: string) {
  const key = `${prefix}-${today().slice(0, 4)}`;
  const { value } = db.get<{ value: number }>('INSERT INTO counters VALUES (?, 1) ON CONFLICT (key) DO UPDATE SET value = value + 1 RETURNING value', key)!;
  return `${key}-${String(value).padStart(5, '0')}`;
}

/**
 * Runs an operation once per client-generated id. A repeated request (double
 * click, retry after a lost connection) returns the first result.
 */
export function once<T>(ctx: Ctx, id: string, kind: string, fn: () => T): T {
  return ctx.db.tx(() => {
    const seen = ctx.db.get('SELECT kind, result FROM operations WHERE id = ?', id);
    if (seen) {
      if (seen.kind !== kind) fail('Identifiant déjà utilisé.', 'duplicate', 409);
      return JSON.parse(seen.result) as T;
    }
    const result = fn();
    ctx.db.run('INSERT INTO operations VALUES (?,?,?,?)', id, kind, JSON.stringify(result ?? null), now());
    return result;
  });
}

export const DEFAULT_SETTINGS = {
  shopName: 'Ma quincaillerie', address: '', phone: '', taxId: '', receiptFooter: 'Merci de votre visite',
  stampDuty: 0, maxDiscount: 0, adjustmentLimit: 0, vatRate: 19,
};
export type Settings = typeof DEFAULT_SETTINGS;
export function settings(db: Db): Settings {
  const stored = Object.fromEntries(db.all('SELECT key, value FROM settings').map(r => [r.key, JSON.parse(r.value)]));
  return { ...DEFAULT_SETTINGS, ...stored };
}

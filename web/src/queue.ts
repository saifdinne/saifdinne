import { get, del } from 'idb-keyval';
import type { SaleInput } from '../../server/sales.ts';

/**
 * Sales that the server has not confirmed yet. Each one is its own record, written and erased alone, so two tabs of the
 * same browser cannot overwrite each other. Nothing is kept in memory only: a sale is on this device, or it is not confirmed.
 */
export interface Waiting {
  sale: SaleInput; total: number; at: string; userId: number; error?: string;
  /** The database it belongs to. Missing on sales kept by an older version. */
  shop?: string;
  /** While the tab that made it is still sending it, the others leave it alone. After that time, that tab is gone. */
  sendingUntil?: number;
}

const STORE = 'ventes';
let opened: Promise<IDBDatabase> | undefined;
/** Some browsers never answer when their storage is damaged. */
const soon = <T>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('Le stockage de cet appareil ne répond pas.')), 4000))]);
function open() {
  return (opened ??= soon(new Promise<IDBDatabase>((yes, no) => {
    const r = indexedDB.open('rackwell-ventes', 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'sale.id' });
    r.onsuccess = () => { r.result.onclose = () => { opened = undefined; }; yes(r.result); };
    r.onerror = () => no(r.error);
  })).catch(e => { opened = undefined; throw e; }));
}
/** Ends once the change is really on the disk. */
async function change<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return soon(new Promise<T>((yes, no) => {
    const t = db.transaction(STORE, mode, { durability: 'strict' });
    const r = fn(t.objectStore(STORE));
    t.oncomplete = () => yes(r.result);
    t.onabort = () => no(t.error ?? new Error('Stockage refusé.'));
  }));
}

/** Tells the other tabs. */
const others = 'BroadcastChannel' in window ? new BroadcastChannel('rackwell-ventes') : null;
export const onOtherTab = (fn: () => void) => { if (others) others.onmessage = fn; };

export async function put(w: Waiting) { await change('readwrite', s => s.put(w)); others?.postMessage(0); }
export async function remove(id: string) { await change('readwrite', s => s.delete(id)); others?.postMessage(0); }
export async function all(): Promise<Waiting[]> {
  // An older version kept every sale in one list.
  const old = await get<Waiting[]>('waiting').catch(() => undefined);
  if (old) { for (const w of old) await put(w); await del('waiting'); }
  return (await change<Waiting[]>('readonly', s => s.getAll())).sort((a, b) => a.at.localeCompare(b.at));
}

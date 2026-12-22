import { get, set } from 'idb-keyval';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Product } from '../../server/catalog.ts';
import type { Settings } from '../../server/db.ts';
import type { SaleInput } from '../../server/sales.ts';
import type { Permission } from '../../shared/permissions.ts';

export type { Product, SaleInput, Settings };
export type Row = Record<string, any>;
export interface Me { setup: boolean; user: { id: number; name: string; permissions: Permission[] } | null; settings: Settings | null }
export interface Customer { id: number; name: string; phone: string; address: string; taxId: string; kind: 'individual' | 'pro'; creditLimit: number; note: string; active: boolean; balance: number }

export class ApiError extends Error {
  code: string;
  constructor(code: string, message: string) { super(message); this.code = code; }
}
export const isOffline = (e: unknown) => e instanceof ApiError && e.code === 'offline';

/** crypto.randomUUID only exists on https and localhost; phones reach the shop PC over plain http. */
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

async function request(method: string, path: string, body?: unknown) {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, signal: AbortSignal.timeout(12_000), ...(body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  } catch {
    setOnline(false);
    throw new ApiError('offline', 'Le serveur Rackwell ne répond pas. Vérifiez que le poste principal est allumé.');
  }
  if ([502, 503, 504].includes(res.status)) { setOnline(false); throw new ApiError('offline', 'Le serveur Rackwell ne répond pas.'); }
  setOnline(true);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && data?.code === 'login') window.dispatchEvent(new Event('rackwell:login'));
    throw new ApiError(data?.code ?? 'server', data?.message ?? "Une erreur s'est produite.");
  }
  return data;
}

/* A tiny store: connection state, plus a counter that makes every screen reload after a change. */
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
let online = true, version = 0;
function setOnline(v: boolean) { if (v !== online) { online = v; emit(); } }
export const refresh = () => { version++; emit(); };
export const useOnline = () => useSyncExternalStore(subscribe, () => online);
const useVersion = () => useSyncExternalStore(subscribe, () => version);

export const fetchMe = () => request('GET', '/me') as Promise<Me>;
export async function post<T = Row>(path: string, body: unknown = {}): Promise<T> {
  const data = await request('POST', path, body);
  refresh();
  return data;
}

/** Loads data and reloads it after every change. With `keep`, the last copy is used when offline. */
export function useApi<T = Row>(path: string | null, keep = false) {
  const v = useVersion();
  const [state, setState] = useState<{ path: string | null; data?: T; error?: string }>({ path });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return;
    let live = true;
    const show = (s: { data?: T; error?: string }) => { if (live) setState(old => ({ path, data: s.data ?? (old.path === path ? old.data : undefined), error: s.error })); };
    request('GET', path).then((data: T) => { show({ data }); if (keep) set(path, data).catch(() => {}); }, async (e: Error) => {
      const saved = keep && isOffline(e) ? await get<T>(path).catch(() => undefined) : undefined;
      show(saved ? { data: saved } : { error: e.message });
    });
    return () => { live = false; };
  }, [path, v, tick, keep]);
  const reload = useCallback(() => setTick(t => t + 1), []);
  const current = state.path === path;
  return { data: current ? state.data : undefined, error: current ? state.error : undefined, reload };
}
export const useProducts = () => useApi<Product[]>('/products', true);
export const useCustomers = () => useApi<Customer[]>('/customers', true);

/* ---- Sales waiting for the server ---- */
export interface Waiting { sale: SaleInput; total: number; at: string; userId: number; error?: string }
let waiting: Waiting[] = [];
const save = async (list: Waiting[]) => { waiting = list; emit(); await set('waiting', list); };
export const loadWaiting = async () => { waiting = (await get<Waiting[]>('waiting').catch(() => undefined)) ?? []; emit(); };
export const useWaiting = () => useSyncExternalStore(subscribe, () => waiting);
export const addWaiting = (w: Waiting) => save([...waiting, w]);
export const dropWaiting = (id: string) => save(waiting.filter(w => w.sale.id !== id));

let sending = false;
/** Sends saved sales in order. The sale id makes a repeated send harmless. */
export async function sendWaiting(userId: number) {
  if (sending) return;
  sending = true;
  let sent = 0;
  try {
    for (const w of waiting.filter(x => x.userId === userId)) {
      try {
        await request('POST', '/sales', { ...w.sale, offline: true });
        await save(waiting.filter(x => x.sale.id !== w.sale.id));
        sent++;
      } catch (e) {
        if (isOffline(e)) break;
        const message = (e as Error).message;
        if (w.error !== message) await save(waiting.map(x => (x.sale.id === w.sale.id ? { ...x, error: message } : x)));
      }
    }
  } finally { sending = false; if (sent) refresh(); }
}

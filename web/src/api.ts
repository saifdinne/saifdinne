import { get, set } from 'idb-keyval';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Product } from '../../server/catalog.ts';
import type { Settings } from '../../server/db.ts';
import type { Paper, PrintJob } from '../../server/printing.ts';
import type { SaleInput } from '../../server/sales.ts';
import type { Permission } from '../../shared/permissions.ts';

export type { Product, SaleInput, Settings };
export type Row = Record<string, any>;
export interface Me { setup: boolean; securePort?: number | null; user: { id: number; name: string; permissions: Permission[] } | null; settings: Settings | null }
export interface Customer { id: number; name: string; phone: string; address: string; taxId: string; kind: 'individual' | 'pro'; creditLimit: number; note: string; active: boolean; balance: number }

export class ApiError extends Error {
  code: string;
  constructor(code: string, message: string) { super(message); this.code = code; }
}
export const isOffline = (e: unknown) => e instanceof ApiError && e.code === 'offline';

/** crypto.randomUUID only exists on https and localhost; phones reach the shop PC over plain http. */
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

/** A phone or a tablet: it scans with its camera and prints on the printer of the shop. */
export const touch = matchMedia('(pointer: coarse)').matches;

async function request(method: string, path: string, body?: unknown, stop?: AbortSignal) {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, signal: AbortSignal.any([AbortSignal.timeout(12_000), ...(stop ? [stop] : [])]), ...(body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  } catch (e) {
    if (stop?.aborted) throw e;
    setOnline(false);
    throw new ApiError('offline', 'Le serveur Rackwell ne répond pas. Vérifiez que le poste principal est allumé.');
  }
  if ([502, 503, 504].includes(res.status)) { setOnline(false); throw new ApiError('offline', 'Le serveur Rackwell ne répond pas.'); }
  setOnline(true);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && data?.code === 'login') { catalog = undefined; window.dispatchEvent(new Event('rackwell:login')); }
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

/** Nothing changes in the data, so these do not make the screens load again. */
export const sendToPrinter = (saleId: string, paper: Paper) => request('POST', '/print', { saleId, paper }) as Promise<{ ready: boolean }>;
export const fetchPrintJob = async (papers: string, stop: AbortSignal) => (await request('GET', `/print/next?papers=${papers}`, undefined, stop)).job as PrintJob | null;
export const fetchSale = (id: string) => request('GET', `/sales/${id}`) as Promise<Row>;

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

/* ---- Articles: one shared copy, updated with what changed ---- */
interface Catalog { tag: string; products: Product[] }
let catalog: Catalog | undefined, catalogError: string | undefined;
let loading: Promise<void> | null = null, again = false, saving: ReturnType<typeof setTimeout> | undefined;

async function loadProducts() {
  try {
    const r: Catalog & { full: boolean } = await request('GET', `/products/changes?since=${encodeURIComponent(catalog?.tag ?? '')}`);
    if (r.full || !catalog) catalog = r;
    else if (r.products.length) {
      const all = new Map(catalog.products.map(p => [p.id, p]));
      const reorder = r.products.some(p => all.get(p.id)?.name !== p.name);
      for (const p of r.products) all.set(p.id, p);
      const products = [...all.values()];
      catalog = { tag: r.tag, products: reorder ? products.sort((a, b) => a.name.localeCompare(b.name, 'fr')) : products };
    }
    catalogError = undefined;
    // The copy for outages is large, so a busy till does not write it after each sale.
    saving ??= setTimeout(() => { saving = undefined; set('/products', catalog!.products).catch(() => {}); }, r.full ? 0 : 5000);
  } catch (e) {
    const saved = !catalog && isOffline(e) ? await get<Product[]>('/products').catch(() => undefined) : undefined;
    if (saved) catalog = { tag: '', products: saved };
    catalogError = catalog ? undefined : (e as Error).message;
  }
  emit();
}
/** Several screens ask at once: they share a request, and a change made meanwhile triggers one more. */
function syncProducts() {
  if (loading) { again = true; return; }
  loading = loadProducts().finally(() => { loading = null; if (again) { again = false; syncProducts(); } });
}
export function useProducts() {
  const v = useVersion();
  useEffect(syncProducts, [v]);
  const data = useSyncExternalStore(subscribe, () => catalog?.products);
  const error = useSyncExternalStore(subscribe, () => catalogError);
  return { data, error };
}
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

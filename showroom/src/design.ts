// A customer's choices, how they travel in the address, and the quantities they imply.
import type { Tile } from './tiles.ts'
import type { Laying, Zone } from './viewer.ts'

export interface Choice { ref: string; laying: Laying; joint: number }
export interface Design { room: string; sol: Choice | null; mur: Choice | null; mur2: Choice | null; height: number; paint: number }

export const ROOMS = [
  { id: 'salle-de-bain', name: 'Salle de bain' }, { id: 'cuisine', name: 'Cuisine' }, { id: 'salon', name: 'Salon' },
  { id: 'patio', name: 'Jardin' }, { id: 'balcon', name: 'Balcon' },
]
export const JOINTS = [
  { name: 'Blanc', color: '#e9e5dc' }, { name: 'Beige', color: '#c9b899' }, { name: 'Gris', color: '#94928d' }, { name: 'Anthracite', color: '#45464a' },
]
export const PAINTS = [
  { name: 'Blanc de chaux', color: '#f2ede2' }, { name: 'Sable', color: '#e2d0ae' }, { name: 'Bleu pâle', color: '#c5d6e2' }, { name: 'Vert d’eau', color: '#c6d6c6' }, { name: 'Terre rose', color: '#dcb5a0' },
]
export const LAYINGS: { id: Laying; name: string }[] = [{ id: 'droite', name: 'Droite' }, { id: 'decalee', name: 'Décalée' }, { id: 'diagonale', name: 'Diagonale' }]

const choiceOut = (c: Choice) => [encodeURIComponent(c.ref), LAYINGS.findIndex(l => l.id === c.laying), c.joint].join('~')
function choiceIn(s: string | undefined): Choice | null {
  if (!s) return null
  const [ref, lay, joint] = s.split('~')
  let name: string
  try { name = decodeURIComponent(ref!) } catch { return null }
  return name ? { ref: name, laying: LAYINGS[Number(lay)]?.id ?? 'droite', joint: JOINTS[Number(joint)] ? Number(joint) : 0 } : null
}

export function toHash(d: Design): string {
  const z = (['sol', 'mur', 'mur2'] as Zone[]).flatMap(k => { const c = d[k]; return c ? [`${k}=${choiceOut(c)}`] : [] })
  return `#${[`p=${d.room}`, ...z, `h=${d.height}`, `c=${d.paint}`].join('&')}`
}

export function fromHash(hash: string): Partial<Design> & { tile?: string } {
  const q = new Map(hash.replace(/^#/, '').split('&').map(p => { const i = p.indexOf('='); return [p.slice(0, i), p.slice(i + 1)] as [string, string] }))
  const out: Partial<Design> & { tile?: string } = {}
  const p = q.get('p'); if (ROOMS.some(r => r.id === p)) out.room = p!
  for (const z of ['sol', 'mur', 'mur2'] as Zone[]) { const c = choiceIn(q.get(z)); if (c) out[z] = c }
  const h = Number(q.get('h')); if (q.has('h') && [0, 1, 2].includes(h)) out.height = h
  const c = Number(q.get('c')); if (q.has('c') && PAINTS[c]) out.paint = c
  const t = q.get('carreau'); if (t) try { out.tile = decodeURIComponent(t) } catch { /* a damaged link opens the plain room */ }
  return out
}

export const jointMm = (t: Pick<Tile, 'w' | 'h'>) => Math.max(t.w, t.h) >= 45 ? 2 : 3
export const defaultChoice = (t: Tile): Choice => ({ ref: t.ref, laying: 'droite', joint: 0 })

/** Pieces and area to order: the bare area, plus the usual allowance for cuts. */
export function quantity(area: number, t: Pick<Tile, 'w' | 'h' | 'price'>, laying: Laying) {
  const waste = laying === 'diagonale' ? 0.15 : 0.1
  const pieces = Math.ceil(area * (1 + waste) / (t.w * t.h / 10000) - 1e-9)
  const m2 = pieces * t.w * t.h / 10000
  return { pieces, m2, waste, price: t.price === null ? null : m2 * t.price }
}

export const size = (t: Pick<Tile, 'w' | 'h'>) => `${String(t.w).replace('.', ',')} × ${String(t.h).replace('.', ',')} cm`
export const money = (v: number) => `${v.toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} DT`
export const metres = (v: number) => `${v.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m²`

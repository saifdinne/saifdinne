// What the customer sees after scanning the sign.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Catalog } from './catalog.ts'
import { defaultChoice, fromHash, JOINTS, jointMm, LAYINGS, metres, money, PAINTS, quantity, ROOMS, size, toHash, type Choice, type Design } from './design.ts'
import type { Tile } from './tiles.ts'
import { Icon, Pills, Sheet } from './ui.tsx'
import { Viewer, ZONES, type Covering, type Room, type Zone } from './viewer.ts'

export const covering = (t: Tile, c: Choice): Covering => ({ image: t.image, w: t.w, h: t.h, finish: t.finish, motif: t.motif, laying: c.laying, jointMm: jointMm(t), jointColor: JOINTS[c.joint]!.color })
export const goesOn = (t: Tile, z: Zone) => t.use === 'partout' || (t.use === 'sol') === (z === 'sol')

const rooms = new Map<string, Promise<Room>>()
export const roomData = (id: string) => {
  if (!rooms.has(id)) rooms.set(id, fetch(`rooms/${id}.json`).then(r => { if (!r.ok) throw new Error('Pièce introuvable.'); return r.json() as Promise<Room> }).catch(e => { rooms.delete(id); throw e }))
  return rooms.get(id)!
}

/** First choice for each room, so that nobody lands on bare walls. */
function start(tiles: Tile[], room: string): Omit<Design, 'room'> {
  const k = ROOMS.findIndex(r => r.id === room), by = (...refs: string[]) => tiles.find(t => t.ref === refs[k])
  const wall = by('EX-01', 'EX-03', 'EX-02', 'EX-04', 'EX-05') ?? tiles.find(t => goesOn(t, 'mur')), floor = by('EX-11', 'EX-12', 'EX-10', 'EX-13', 'EX-12') ?? tiles.find(t => goesOn(t, 'sol'))
  const second = by('EX-07', 'EX-03', 'EX-02', 'EX-02', 'EX-05')
  return { sol: floor ? defaultChoice(floor) : null, mur: wall && k !== 1 ? defaultChoice(wall) : null, mur2: second ? defaultChoice(second) : wall ? defaultChoice(wall) : null, height: 1, paint: 0 }
}

function open(tiles: Tile[]): Design {
  const h = fromHash(location.hash), known = (c: Choice | null | undefined) => c && tiles.some(t => t.ref === c.ref) ? c : null
  const asked = h.tile ? tiles.find(t => t.ref.toLowerCase() === h.tile!.toLowerCase()) : undefined
  const room = h.room ?? 'salle-de-bain', s = start(tiles, room)
  if (asked) return { room, ...s, ...(goesOn(asked, 'sol') ? { sol: defaultChoice(asked) } : { mur: defaultChoice(asked) }) }
  if (h.room) return { room, sol: known(h.sol), mur: known(h.mur), mur2: known(h.mur2), height: h.height ?? 1, paint: h.paint ?? 0 }
  return { room, ...s }
}

export function Customer({ catalog }: { catalog: Catalog }) {
  const { tiles, shop } = catalog
  const [design, setDesign] = useState(() => open(tiles)), [zone, setZone] = useState<Zone>(() => { const t = fromHash(location.hash).tile; const f = t && tiles.find(x => x.ref.toLowerCase() === t.toLowerCase()); return f && goesOn(f, 'sol') ? 'sol' : 'mur' })
  const [room, setRoom] = useState<Room | null>(null), [busy, setBusy] = useState(true), [sheet, setSheet] = useState<'' | 'tune' | 'send'>(''), [hint, setHint] = useState(true), [broken, setBroken] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null), viewer = useRef<Viewer | null>(null), kept = useRef(new Map<string, Design>()), strip = useRef<HTMLDivElement>(null)
  const tile = (c: Choice | null) => c ? tiles.find(t => t.ref === c.ref) : undefined

  useEffect(() => {
    try {
      const v = viewer.current = new Viewer(canvas.current!)
      v.onTap = z => { setZone(z); setHint(false) }
      return () => v.destroy()
    } catch { setBroken('Ce téléphone ne peut pas afficher la 3D. Essayez avec un navigateur à jour.') }
  }, [])
  const load = () => {
    let live = true; setBusy(true); setBroken('')
    roomData(design.room).then(async r => { await viewer.current?.setRoom(r, 'rooms'); if (live) { setRoom(r); setBusy(false) } })
      .catch(() => { if (live) { setBusy(false); setBroken('La pièce ne s’est pas chargée. Vérifiez la connexion.') } })
    return () => { live = false }
  }
  useEffect(load, [design.room])
  useEffect(() => {
    for (const z of ZONES) { const t = tile(design[z]); viewer.current?.setCover(z, t && covering(t, design[z]!)).catch(() => setBroken('L’image du carreau ne s’est pas chargée.')) }
    viewer.current?.setWalls(room?.heights[design.height] ?? 9, PAINTS[design.paint]!.color)
    history.replaceState(null, '', toHash(design)); kept.current.set(design.room, design)
  }, [design, room, tiles])
  useEffect(() => { strip.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [zone, design.room])
  useEffect(() => { const t = setTimeout(() => setHint(false), 9000); return () => clearTimeout(t) }, [])

  const names: Record<Zone, string> = { sol: 'Sol', mur: 'Murs', mur2: room?.second ?? '…' }
  const choice = design[zone], current = tile(choice)
  const list = useMemo(() => tiles.filter(t => goesOn(t, zone)), [tiles, zone])
  const change = (c: Choice | null) => setDesign(d => ({ ...d, [zone]: c }))
  const go = (id: string) => {
    const next = kept.current.get(id) ?? { room: id, ...start(tiles, id), ...(catalog.examples ? {} : { sol: design.sol, mur: design.mur, mur2: design.mur2 }) }
    setDesign(next); if (!next[zone]) setZone((['mur', 'mur2', 'sol'] as Zone[]).find(z => next[z]) ?? zone)
  }

  return <main class="app">
    <div class="view">
      <canvas ref={canvas} tabIndex={0} aria-label={`Vue à 360° : ${ROOMS.find(r => r.id === design.room)!.name}. Glissez pour regarder autour, touchez un mur ou le sol pour le choisir.`} />
      <nav class="rooms" aria-label="Pièces">{ROOMS.map(r => <button key={r.id} aria-pressed={r.id === design.room} onClick={() => go(r.id)}>{r.name}</button>)}</nav>
      {busy && <p class="note" role="status">Chargement de la pièce…</p>}
      {broken && <p class="note bad" role="alert">{broken} <button onClick={load}>Réessayer</button></p>}
      {!busy && !broken && hint && <p class="note">Glissez pour tourner. Touchez un mur ou le sol.</p>}
      {catalog.examples && <p class="tag">Carreaux d’exemple</p>}
    </div>
    <section class="panel" aria-label="Carreaux">
      <div class="bar">
        <div class="zones" role="group" aria-label="Où poser">{(['mur', 'mur2', 'sol'] as Zone[]).map(z => <button key={z} aria-pressed={z === zone} onClick={() => setZone(z)}>{names[z]}</button>)}</div>
        <button class="round" aria-label="Pose, joints et couleur" onClick={() => setSheet('tune')}><Icon name="tune" /></button>
        <button class="primary" onClick={() => setSheet('send')}><Icon name="send" />Envoyer</button>
      </div>
      <p class="current" aria-live="polite">{current ? <><b>{current.name}</b> <span>{current.ref} · {size(current)}{current.price !== null && ` · ${money(current.price)}/m²`}</span></> : <><b>Sans carreaux</b> <span>{zone === 'sol' ? 'sol nu' : 'mur peint'}</span></>}</p>
      <div class="strip" ref={strip}>
        {list.map(t => <button key={t.id} class="tile" aria-pressed={t.ref === choice?.ref} onClick={() => change({ ...(choice ?? defaultChoice(t)), ref: t.ref })}>
          <Thumb tile={t} /><span>{t.name}</span><small>{size(t)}</small></button>)}
        <button class="tile" aria-pressed={!choice} onClick={() => change(null)}><i class="thumb none" /><span>Sans</span><small>{zone === 'sol' ? 'sol nu' : 'peinture'}</small></button>
        {!list.length && <p class="empty">Aucun carreau pour cette surface.</p>}
      </div>
    </section>
    {sheet === 'tune' && <Sheet title={`Pose : ${names[zone].toLowerCase()}`} onClose={() => setSheet('')}>
      {choice && <><Pills label="Pose" value={choice.laying} options={LAYINGS} onChange={laying => change({ ...choice, laying })} />
        <Pills label="Joints" value={choice.joint} options={JOINTS.map((j, id) => ({ id, ...j }))} onChange={joint => change({ ...choice, joint })} /></>}
      {zone === 'mur' && room && <Pills label="Hauteur des carreaux" value={design.height} options={room.heights.map((h, id) => ({ id, name: id === 2 ? 'Tout le mur' : `${h.toFixed(2).replace('.', ',')} m` }))} onChange={height => setDesign(d => ({ ...d, height }))} />}
      <Pills label="Peinture" value={design.paint} options={PAINTS.map((p, id) => ({ id, ...p }))} onChange={paint => setDesign(d => ({ ...d, paint }))} />
    </Sheet>}
    {sheet === 'send' && <Send design={design} tiles={tiles} names={names} whatsapp={shop.whatsapp} viewer={viewer.current} onClose={() => setSheet('')} />}
  </main>
}

export const Thumb = ({ tile: t }: { tile: Tile }) => t.motif === 'rosace'
  ? <i class="thumb four" aria-hidden="true">{[0, 90, 270, 180].map(a => <img key={a} src={t.image} alt="" loading="lazy" style={{ transform: `rotate(${a}deg)` }} />)}</i>
  : <img class="thumb" src={t.image} alt="" loading="lazy" />

const area = (s: string) => { const v = Number(s.replace(',', '.')); return v > 0 && v < 10000 ? v : 0 }

function Send({ design, tiles, names, whatsapp, viewer, onClose }: { design: Design; tiles: Tile[]; names: Record<Zone, string>; whatsapp: string; viewer: Viewer | null; onClose: () => void }) {
  const [m2, setM2] = useState<Record<Zone, string>>({ sol: '', mur: '', mur2: '' }), [done, setDone] = useState('')
  const lines = (['mur', 'mur2', 'sol'] as Zone[]).flatMap(z => { const c = design[z], t = c && tiles.find(x => x.ref === c.ref); return t ? [{ z, c: c!, t, q: area(m2[z]) ? quantity(area(m2[z]), t, c!.laying) : null }] : [] })
  const room = ROOMS.find(r => r.id === design.room)!.name, link = location.href.split('#')[0] + toHash(design)
  const text = [`Mon choix pour : ${room}`, ...lines.map(({ z, t, q }) => `• ${names[z]} : ${t.name}, réf. ${t.ref}, ${size(t)}${q ? `, ${q.pieces} pièces (${metres(q.m2)})` : ''}`), link].join('\n')
  const total = lines.reduce((s, l) => s + (l.q?.price ?? 0), 0)
  const say = (s: string) => { setDone(s); setTimeout(() => setDone(''), 3000) }
  const picture = async () => {
    const b = await viewer?.picture(); if (!b) return say('L’image n’a pas pu être faite.')
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${design.room}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
  return <Sheet title="Votre choix" onClose={onClose}>
    <p class="lead">Notez la surface pour avoir une quantité, puis envoyez votre choix au vendeur.</p>
    <ul class="lines">{lines.map(({ z, t, q }) => <li key={z}><Thumb tile={t} /><div><b>{names[z]} : {t.name}</b><small>Réf. {t.ref} · {size(t)}</small>
      {q && <small class="strong">{q.pieces} pièces, soit {metres(q.m2)}{q.price !== null && `, ${money(q.price)}`}</small>}</div>
      <label>m²<input inputMode="decimal" value={m2[z]} onInput={e => { const v = e.currentTarget.value; setM2(o => ({ ...o, [z]: v })) }} aria-label={`Surface en m², ${names[z]}`} /></label></li>)}
      {!lines.length && <li>Aucun carreau choisi pour cette pièce.</li>}</ul>
    {lines.some(l => l.q) && <p class="lead">Quantités avec 10 % de plus pour les coupes (15 % en diagonale){total > 0 && <>, total estimé <b>{money(total)}</b></>}. À confirmer par le vendeur.</p>}
    <div class="actions">
      <a class="primary" target="_blank" rel="noopener" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`}><Icon name="send" />WhatsApp</a>
      <button onClick={picture}><Icon name="camera" />Garder l’image</button>
      <button onClick={() => navigator.clipboard.writeText(text).then(() => say('Copié.'), () => say('La copie est bloquée par le navigateur.'))}>Copier</button>
    </div>
    <p role="status" class="lead">{done}</p>
  </Sheet>
}

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fromHash, quantity, toHash, type Design } from '../src/design.ts'
import { checkShop, checkTile } from '../src/tiles.ts'

test('a design survives the trip through a link', () => {
  const d: Design = { room: 'patio', sol: { ref: 'MB 60/60-é', laying: 'diagonale', joint: 2 }, mur: null, mur2: { ref: 'A&h=2', laying: 'decalee', joint: 0 }, height: 2, paint: 3 }
  const { mur, ...rest } = d
  assert.equal(mur, null); assert.deepEqual(fromHash(toHash(d)), rest)
})

test('a damaged or foreign link is ignored', () => {
  assert.deepEqual(fromHash('#p=cave&sol=%E0%A4%A&h=9&c=77&carreau=%'), {})
  assert.deepEqual(fromHash(''), {})
})

test('quantities round up to whole pieces, with the allowance for cuts', () => {
  const t = { w: 60, h: 60, price: 45.5 }
  const q = quantity(10, t, 'droite')
  assert.equal(q.pieces, 31); assert.ok(Math.abs(q.m2 - 11.16) < 1e-9); assert.ok(Math.abs(q.price! - 507.78) < 1e-6)
  assert.equal(quantity(10, t, 'diagonale').pieces, 32)
  assert.equal(quantity(3.6, { ...t, price: null }, 'droite').price, null)
})

test('a tile is checked before it is published', () => {
  const ok = { ref: ' R-1 ', name: 'Bleu', w: 20, h: 20, use: 'mur', finish: 'mat', motif: 'rosace', price: '' }
  assert.deepEqual(checkTile(ok), { ...ok, ref: 'R-1', price: null })
  for (const bad of [{ ref: '<b>' }, { ref: 'a~b' }, { name: '' }, { w: 0 }, { h: 'x' }, { use: 'toit' }, { price: -1 }, { h: 30 }]) assert.equal(typeof checkTile({ ...ok, ...bad }), 'string', JSON.stringify(bad))
  assert.equal(typeof checkTile(null), 'string')
})

test('a Tunisian number gets its country code', () => {
  assert.deepEqual(checkShop({ name: 'X', whatsapp: '20 000 000' }), { name: 'X', whatsapp: '21620000000' })
  assert.equal(typeof checkShop({ name: 'X', whatsapp: '123' }), 'string')
})

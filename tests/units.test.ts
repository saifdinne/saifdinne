import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCsv } from '../server/catalog.ts';
import { csvCell } from '../server/reports.ts';
import { formatMoney, formatQty, formatQtyUnit, normalize, parseMilli } from '../shared/units.ts';

test('reads and writes dinars with three decimals', () => {
  assert.equal(parseMilli('12,5'), 12500);
  assert.equal(parseMilli('1 250.075'), 1250075);
  assert.equal(parseMilli(',5'), 500);
  for (const bad of ['', 'abc', '1,2345', '1,2,3', '-']) assert.equal(parseMilli(bad), null, bad);
  assert.equal(formatMoney(1234567), '1\u00a0234,567\u00a0DT');
  assert.equal(formatMoney(-50, false), '-0,050');
  assert.equal(formatQty(1500), '1,5');
  assert.equal(formatQty(2000), '2');
  assert.equal(formatQtyUnit(2000, 'rouleau'), '2\u00a0rouleaux');
  assert.equal(formatQtyUnit(1500, 'pièce'), '1,5\u00a0pièce');
  assert.equal(formatQtyUnit(9000, 'kg'), '9\u00a0kg');
});
test('search ignores accents, case and the way sizes are typed', () => {
  assert.equal(normalize('Écrou  4×40'), normalize('ecrou 4x40'));
  assert.equal(normalize('Câble 2,5'), 'cable 2.5');
  assert.ok(normalize('vis 3x2,5 مسمار').includes('مسمار'));
});
test('reads CSV with quotes and either separator', () => {
  assert.deepEqual(parseCsv('\ufeffa;b\n"x;1";"say ""hi"""\n\n'), [['a', 'b'], ['x;1', 'say "hi"']]);
  assert.deepEqual(parseCsv('a,b\r\n1,2'), [['a', 'b'], ['1', '2']]);
});
test('exported text cannot run as an Excel formula', () => {
  assert.equal(csvCell('=1+1'), "'=1+1");
  assert.equal(csvCell('-1,500'), '-1,500');
});

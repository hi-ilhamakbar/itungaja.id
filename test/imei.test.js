import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bacaAngka, hitungImei } from '../public/js/hitung-imei.js';

test('charges only the excess over USD 500 at the airport', () => {
  assert.deepEqual(hitungImei(1000, 18155, true), {
    harga: 18155000, pembebasan: 9077500, nilaiPabean: 9077500, beaMasuk: 908000, ppn: 1099000, total: 2007000,
  });
  assert.equal(hitungImei(500, 18155, true).total, 0);
  assert.equal(hitungImei(300, 18155, true).total, 0);
});

test('charges the full value when registered after the airport', () => {
  assert.equal(hitungImei(300, 10000, false).total, 300000 + 363000);
});

test('reads Indonesian and English number formats', () => {
  assert.equal(bacaAngka('18.155'), 18155);
  assert.equal(bacaAngka(' 1.299,50 '), 1299.5);
  assert.equal(bacaAngka('1,299.50'), 1299.5);
  assert.equal(bacaAngka('1299.5'), 1299.5);
  for (const t of ['', '-5', '1e3', '12.34.56', 'abc', '<b>']) assert.ok(Number.isNaN(bacaAngka(t)), t);
});

test('example table on the page matches the calculator', () => {
  const html = readFileSync(new URL('../public/pajak-imei/index.html', import.meta.url), 'utf8');
  const rows = [...html.matchAll(/<tr data-usd="(\d+)">.*?<td>([\d.]+)<\/td><td>([\d.]+)<\/td><\/tr>/g)];
  assert.equal(rows.length, 4);
  for (const [, usd, bandara, kantor] of rows) {
    assert.equal(bacaAngka(bandara), hitungImei(+usd, 18155, true).total);
    assert.equal(bacaAngka(kantor), hitungImei(+usd, 18155, false).total);
  }
});

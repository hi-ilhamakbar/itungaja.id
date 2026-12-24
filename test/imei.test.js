import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bacaAngka, hitungImei } from '../public/js/hitung-imei.js';
import { ambilKurs, keRupiah } from '../public/js/kurs.js';

test('charges only the excess over USD 500 at the airport', () => {
  assert.deepEqual(hitungImei(1000, 18155, 18155, true), {
    harga: 18155000, pembebasan: 9077500, nilaiPabean: 9077500, beaMasuk: 908000, ppn: 1099000, total: 2007000,
  });
  assert.equal(hitungImei(500, 18155, 18155, true).total, 0);
  assert.equal(hitungImei(300, 18155, 18155, true).total, 0);
});

// Handwritten customs example for an iPhone 13 Pro Max; its PPh lines no longer apply.
test('matches a worked customs example', () => {
  const { beaMasuk, ppn } = hitungImei(17000000, 1, 15357, true);
  assert.deepEqual({ beaMasuk, ppn }, { beaMasuk: 933000, ppn: 1128000 });
});

test('charges the full value when registered after the airport', () => {
  assert.equal(hitungImei(300, 10000, 10000, false).total, 300000 + 363000);
});

test('converts the price and the allowance with their own rates', () => {
  // SGD 1.500 x 14.000 = 21.000.000, minus USD 500 x 18.000.
  assert.equal(hitungImei(1500, 14000, 18000, true).nilaiPabean, 12000000);
});

test('derives rupiah rates and rejects bad data', () => {
  assert.deepEqual(keRupiah({ IDR: '18000', JPY: '160', USD: '1' }, ['JPY', 'USD']), { JPY: 113, USD: 18000 });
  assert.throws(() => keRupiah({ IDR: '18000' }, ['SGD']));
  assert.throws(() => keRupiah({ IDR: '<b>', USD: '1' }, ['USD']));
});

test('falls back to the second source when the first fails', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => (url.includes('coinbase')
    ? new Response('', { status: 500 })
    : Response.json({ rates: { IDR: 18000, USD: 1 } })));
  assert.deepEqual((await ambilKurs(['USD'])).kurs, { USD: 18000 });
});

test('reads Indonesian and English number formats', () => {
  assert.equal(bacaAngka('18.155'), 18155);
  assert.equal(bacaAngka(' 1.299,50 '), 1299.5);
  assert.equal(bacaAngka('1,299.50'), 1299.5);
  assert.equal(bacaAngka('1299.5'), 1299.5);
  for (const t of ['', '-5', '1e3', '12.34.56', 'abc', '<b>']) assert.ok(Number.isNaN(bacaAngka(t)), t);
});

for (const path of ['pajak-imei', 'en/imei-tax']) {
  test(`example table on ${path} matches the calculator`, () => {
    const html = readFileSync(new URL(`../public/${path}/index.html`, import.meta.url), 'utf8');
    const rows = [...html.matchAll(/<tr data-usd="(\d+)">.*?<td>([\d.,]+)<\/td><td>([\d.,]+)<\/td><\/tr>/g)];
    assert.equal(rows.length, 4);
    for (const [, usd, bandara, kantor] of rows) {
      assert.equal(bacaAngka(bandara), hitungImei(+usd, 18155, 18155, true).total);
      assert.equal(bacaAngka(kantor), hitungImei(+usd, 18155, 18155, false).total);
    }
  });
}

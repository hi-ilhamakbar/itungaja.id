import assert from 'node:assert/strict';
import test from 'node:test';
import { akarFungsi, ekstrem, integral, turunan } from '../public/js/grafik.js';
import { arusKas, bunga, cicilan, investasi, irr, model } from '../public/js/keuangan.js';
import { format, hitung, nilaiPohon, urai } from '../public/js/mesin.js';
import { jalankan, susun } from '../public/js/program.js';
import { catat, jumlahkan } from '../public/js/struk.js';
import { gabungKurs } from '../public/js/kurs.js';
import { bersihkan, selesaikan } from '../public/js/selesaikan.js';

const dekat = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} != ${b}`);
const id = (s, o) => hitung(s, { lokal: 'id', sudut: 'deg', ...o });
const en = (s, o) => hitung(s, { lokal: 'en', sudut: 'deg', ...o });
const galat = (f, kode) => assert.throws(f, (e) => e.kode === kode, kode);

test('arithmetic follows the usual order', () => {
  for (const [s, v] of [['1+2×3', 7], ['(1+2)×3', 9], ['2^3^2', 512], ['−2^2', -4], ['2^−1', 0.5], ['10−4−3', 3], ['8:2:2', 2], ['2(3+4)', 14], ['7 mod 3', 1], ['5!', 120], ['√16+1', 5], ['(2+3', 5], ['200+10%', 220], ['200−10%', 180], ['50×10%', 5]]) assert.equal(id(s), v, s);
  assert.equal(id('0,1+0,2−0,3'), 0);
});

test('numbers follow the page language', () => {
  assert.deepEqual(['1.500', '1.500,25', '1,5', '0.125', '1.234.567', '2E3', '1.5'].map((s) => id(s)), [1500, 1500.25, 1.5, 0.125, 1234567, 2000, 1.5]);
  assert.deepEqual(['1,500', '1,500.25', '1.5', '0.125'].map((s) => en(s)), [1500, 1500.25, 1.5, 0.125]);
  assert.deepEqual([format(1234567.891, 'id'), format(1234567.891, 'en'), format(0.1 + 0.2, 'id'), format(1.5e20, 'id'), format(-5, 'id')], ['1.234.567,891', '1,234,567.891', '0,3', '1,5E20', '−5']);
  // Whatever is shown can be typed back in.
  for (const x of [1.5e20, 2e-12, 1234.5, 0.000123, -7.25, 1e15]) for (const l of ['id', 'en']) dekat(hitung(format(x, l), { lokal: l }), x);
});

test('scientific functions', () => {
  for (const [s, v] of [['sin(30)', 0.5], ['sin(180)', 0], ['cos(90)', 0], ['tan(45)', 1], ['asin(1)', 90], ['log(1000)', 3], ['log(8;2)', 3], ['ln(e)', 1], ['e^0', 1], ['5P2', 20], ['5C2', 10], ['52C5', 2598960], ['root(27;3)', 3], ['root(−8;3)', -2], ['phi', 1.618033988749895], ['2π', 2 * Math.PI], ['gcd(12;18)', 6], ['lcm(4;6)', 12], ['sin 30 + 1', 1.5], ['deg(π)', 180], ['rad(180)', Math.PI], ['round(2,345;2)', 2.35]]) dekat(id(s), v);
  dekat(hitung('sin(π/2)', { lokal: 'id', sudut: 'rad' }), 1);
  dekat(hitung('sin(100)', { lokal: 'id', sudut: 'grad' }), 1);
  assert.equal(id('ans×2', { nilai: new Map([['ans', 21]]) }), 42);
});

test('bad input is reported, never executed', () => {
  galat(() => id('1/0'), 'nol');
  galat(() => id('√(−1)'), 'domain');
  galat(() => id('tan(90)'), 'domain');
  galat(() => id('171!'), 'besar');
  galat(() => id('2,5!'), 'domain');
  galat(() => id('1+'), 'sintaks');
  galat(() => id(''), 'sintaks');
  galat(() => id('root(8)'), 'argumen');
  galat(() => id('constructor'), 'nama');
  galat(() => id('alert(1)'), 'nama');
  galat(() => id('('.repeat(1500)), 'sintaks');
  assert.ok(id('999999999C2') > 0);
});

test('loans, interest and investments', () => {
  const a = cicilan(100_000_000, 12, 12);
  dekat(a.pertama, 8884878.8678, 1e-9);
  dekat(a.baris.reduce((s, b) => s + b.pokok, 0), 100_000_000);
  dekat(cicilan(12_000_000, 10, 12, 'flat').pertama, 1_100_000);
  dekat(cicilan(12_000_000, 12, 12, 'menurun').terakhir, 1_010_000);
  dekat(cicilan(12_000_000, 0, 12).pertama, 1_000_000);
  dekat(bunga(1000, 10, 2, 'tunggal').akhir, 1200);
  dekat(bunga(1000, 10, 2, 'majemuk', 1).akhir, 1210);
  dekat(investasi(0, 1_000_000, 12, 1).saldo, 12682503.0132, 1e-9);
});

test('cash flow and projection', () => {
  const k = arusKas(1000, [500, 500, 500], 10);
  dekat(k.npv, 243.42599549);
  dekat(k.irr, 23.3751928528);
  dekat(k.balikModal, 2);
  assert.equal(irr([100, 100]), null);
  const m = model({ pendapatan: 1000, tumbuh: 10, variabel: 40, tetap: 300, naikTetap: 0, pajak: 10, tahun: 2 });
  dekat(m.impas, 500);
  dekat(m.baris[0].bersih, 270);
  dekat(m.baris[1].omzet, 1100);
});

test('graph analysis', () => {
  const f = (s) => { const n = urai(s, { lokal: 'en', variabel: ['x'] }); return (x) => { try { return nilaiPohon(n, new Map([['x', x]])); } catch { return NaN; } }; };
  assert.deepEqual(akarFungsi(f('x^2-4'), -10, 10), [-2, 2]);
  assert.deepEqual(akarFungsi(f('x^2'), -10, 10), [0]);
  assert.deepEqual(akarFungsi(f('1/x'), -10, 10), []);
  assert.equal(akarFungsi(f('tan(x)'), -5, 5).length, 3);
  assert.deepEqual(ekstrem(f('x^3-3x'), -5, 5).map((p) => [Math.round(p.x), Math.round(p.y), p.jenis]), [[-1, 2, 'maks'], [1, -2, 'min']]);
  dekat(integral(f('x^2'), 0, 3), 9);
  dekat(integral(f('sqrt(x)'), 0, 4), 16 / 3, 1e-4);
  assert.ok(Number.isNaN(integral(f('tan(x)'), 0, 2)));
  assert.ok(Number.isNaN(integral(f('1/x'), 0, 1)));
  dekat(turunan(f('xsin(x)'), 1), Math.sin(1) + Math.cos(1), 1e-6);
});

test('programs run, and mistakes name their line', () => {
  const jalan = (s, m = []) => jalankan(susun(s), m, String);
  assert.deepEqual(jalan('INPUT n "Banyak"\nt = 0\nFOR i = 1 TO n\n  t = t + i\nNEXT\nPRINT "Total", t', [['n', 10]]), ['Total 55']);
  assert.deepEqual(jalan('x = 3\nWHILE x > 0\nIF x = 2 THEN\nPRINT "dua"\nELSE\nPRINT x\nEND IF\nx = x - 1\nWEND'), ['3', 'dua', '1']);
  assert.deepEqual(jalan('FOR i = 0 TO 0.3 STEP 0.1\nk = i\nNEXT\nPRINT round(k, 1)\nIF 1 > 2 THEN PRINT "a" ELSE PRINT "b"\nEND\nPRINT "c"'), ['0.3', 'b']);
  const di = (s, kode, baris) => assert.throws(() => jalan(s), (e) => e.kode === kode && e.baris === baris, kode);
  di('x = 1\nWHILE 1\nx = x + 1\nWEND', 'lama', 3);
  di('PRINT 1\nPRINT y', 'nama', 2);
  di('PRINT 1/0', 'nol', 1);
  di('NEXT', 'blok', 1);
  di('FOR i = 1 TO 2\nPRINT i', 'belumTutup', 2);
  di('LOMPAT 10', 'perintah', 1);
});

test('solves problems step by step', () => {
  const s = (x) => selesaikan(x, 'id', (i) => i);
  assert.equal(s('12 + 8 × (5 − 2) =').jawaban, '36');
  assert.deepEqual(s('1 + 2 × (5 − 2)').langkah.map((l) => l.judul), ['Tulis soalnya', 'Hitung 5 − 2 = 3', 'Hitung 2 × 3 = 6', 'Hitung 1 + 6 = 7']);
  assert.equal(s('1/2 + 1/3').jawaban, '0,8333333333 = 5/6');
  assert.equal(s('200 + 10%').jawaban, '220');
  assert.equal(s('2x + 5 = 15').jawaban, 'x = 5');
  assert.equal(s('3(x − 2) = x + 4').jawaban, 'x = 5');
  assert.equal(s('x^2 − 5x + 6 = 0').jawaban, 'x = 3 atau x = 2');
  assert.equal(s('x² + 1 = 0').jawaban, 'Tidak ada jawaban bilangan real, karena D negatif');
  assert.equal(s('x + 1 = x').jawaban, 'Tidak ada jawaban');
  assert.equal(s('2 + 2 = 5').jawaban, 'Salah');
  galat(() => s('x + y = 3'), 'jenis');
  galat(() => s('x^3 = 8'), 'jenis');
  assert.equal(bersihkan('1. 12 x 4 = ?\nx2 - 5x + 6 = 0'), '12 × 4 =\nx^2 - 5x + 6 = 0');
  assert.equal(bersihkan('Kerjakan soal berikut\nTentukan nilai x dari 2x + 5 = 15 !\n2) Hitunglah 12 + 8 : 4 = ....'), '2x + 5 = 15\n12 + 8 : 4 =');
  assert.equal(bersihkan('1.125+48 x (17-9) =\n2.3x+7=22\n4.144 :12'), '125+48 × (17-9) =\n3x+7=22\n4.144 :12');
  assert.equal(bersihkan('x> -5x+6=0\n(2+3) x 4\n2x(3)'), 'x^2 -5x+6=0\n(2+3) × 4\n2x(3)');
  assert.equal(bersihkan('1.500 + 2.500'), '1.500 + 2.500');
});

test('receipt lines always add up to the total', () => {
  const h = (s) => hitung(s, { lokal: 'id' });
  const baris = [catat('3×15.000', '+', 'Kopi', h), catat('10%', '−', 'Diskon', h), catat('11%', '+', 'PPN', h)];
  const s = jumlahkan(baris);
  assert.deepEqual(s.baris.map((b) => b.nilai), [45000, 4500, 4455]);
  assert.equal(s.total, 44955);
  assert.equal(jumlahkan([catat('0,1', '+', '', h), catat('0,2', '+', '', h)]).total, 0.3);
});

test('world rates prefer live, but not when they look wrong', () => {
  const r = gabungKurs({ IDR: '18000', ERN: '381', BTC: '0.00001' }, { IDR: 17900, ERN: 15, HRK: 7, KID: 1.5 });
  assert.deepEqual([...r], [['ERN', { nilai: 15, langsung: false }], ['IDR', { nilai: 18000, langsung: true }], ['KID', { nilai: 1.5, langsung: false }]]);
  assert.deepEqual([...gabungKurs({ IDR: '18000', BTC: '0.00001' }, undefined, (k) => k !== 'BTC').keys()], ['IDR']);
});

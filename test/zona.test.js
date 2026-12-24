import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { bacaBandara, bacaKota, cariLokasi, hurufAwal } from '../public/js/lokasi.js';
import { bagian, keInstan, labelUtc, selisihMenit } from '../public/js/zona-waktu.js';

const data = (p) => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url), 'utf8'));
const bandara = bacaBandara(data('bandara.json'));
const kota = (q) => bacaKota(data(`kota/${hurufAwal(q)}.json`));
const jam = (t, z) => { const b = bagian(t, z); return `${b.tanggal} ${b.jam}:${b.menit}`; };

test('converts one local time to other zones', () => {
  const t = keInstan({ tahun: 2026, bulan: 12, tanggal: 25, jam: 1, menit: 30 }, 'Asia/Jakarta');
  assert.equal(jam(t, 'Asia/Jakarta'), '25 1:30');
  assert.equal(jam(t, 'Asia/Kolkata'), '25 0:0');
  assert.equal(jam(t, 'America/New_York'), '24 13:30');
});

test('follows daylight saving time', () => {
  for (const [bulan, menit] of [[1, -300], [7, -240]]) {
    const t = keInstan({ tahun: 2026, bulan, tanggal: 10, jam: 9, menit: 0 }, 'America/New_York');
    assert.equal(selisihMenit(t, 'America/New_York'), menit);
    assert.equal(bagian(t, 'America/New_York').jam, 9);
  }
  // Early morning right after the 2026 spring change (8 March, 02:00).
  const t = keInstan({ tahun: 2026, bulan: 3, tanggal: 8, jam: 3, menit: 30 }, 'America/New_York');
  assert.equal(jam(t, 'America/New_York'), '8 3:30');
});

test('labels UTC offsets', () => {
  assert.deepEqual([420, -180, 0, 345, -210].map(labelUtc), ['UTC+7', 'UTC−3', 'UTC+0', 'UTC+5:45', 'UTC−3:30']);
});

test('finds cities, airports and IATA codes', () => {
  const cari = (q) => cariLokasi(q, bandara, kota(q));
  assert.equal(cari('cgk')[0].kode, 'CGK');
  assert.equal(cari('Jakarta')[0].zona, 'Asia/Jakarta');
  assert.ok(cari('jakarta').some((l) => l.kode === 'HLP'));
  assert.ok(cari('soekarno').some((l) => l.kode === 'CGK'));
  assert.equal(cari('heathrow')[0].kode, 'LHR');
  assert.equal(cari('new york')[0].nama, 'New York City');
  assert.equal(cari('paris')[0].negara, 'FR');
  assert.ok(cari('cibodas').some((l) => l.negara === 'ID'));
  assert.equal(cari('sao paulo')[0].nama, 'São Paulo');
  assert.equal(cari('Mekkah')[0].zona, 'Asia/Riyadh');
  assert.deepEqual(cari('x'), []);
});

test('every data file is complete, searchable and uses valid zones', () => {
  assert.ok(bandara.length > 7900);
  let jumlah = 0;
  const zona = new Set(bandara.map((b) => b.zona));
  for (const f of readdirSync(new URL('../public/data/kota/', import.meta.url))) {
    for (const k of bacaKota(data(`kota/${f}`))) {
      jumlah += 1;
      zona.add(k.zona);
      assert.equal(`${hurufAwal(k.nama)}.json`, f, k.nama);
    }
  }
  assert.ok(jumlah > 200_000);
  for (const z of zona) assert.doesNotThrow(() => new Intl.DateTimeFormat('en', { timeZone: z }), z);
});

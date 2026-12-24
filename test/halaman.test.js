import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { HALAMAN, berkas, namaOg, susunSemua } from '../scripts/halaman.js';

test('generated pages are up to date (run: npm run halaman)', () => {
  for (const [jalur, isi] of susunSemua()) assert.ok(readFileSync(jalur, 'utf8') === isi, jalur);
});

test('every page has both languages, a preview image and working internal links', () => {
  for (const h of HALAMAN) {
    for (const b of [0, 1]) {
      assert.ok(existsSync(`public/og/${namaOg(h, b)}.png`), namaOg(h, b));
      assert.ok(h.title[b].length <= 65 && h.desc[b].length <= 160, `${h.url[b]} title or description is too long`);
      const html = readFileSync(berkas(h.url[b]), 'utf8');
      for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"#]*)/g)) assert.ok(existsSync(berkas(url)), `${h.url[b]} -> ${url}`);
      const id = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(new Set(id).size, id.length, `${h.url[b]} repeats an id`);
    }
  }
});

// Draws the link preview images. Needs Playwright with Chromium and a running `npm start`.
// Pass file names to redraw only those, for example: node scripts/buat-og.js kalkulator-saku
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { HALAMAN, namaOg } from './halaman.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const logo = readFileSync('public/logo.svg', 'utf8');
const pilih = process.argv.slice(2);
// Headline and logo stay in the middle 630px, because chat apps crop previews to a square.
const GAYA = `#o{display:grid;grid-template-columns:275px 650px 275px;width:1200px;height:630px}
.s{display:flex;flex-direction:column;justify-content:space-around;align-items:center;color:#b3122f;font-size:300px;line-height:.8}
.s:first-child{background:#fff}.s:last-child{background:#ffe07a}.s b{font-weight:700}
.t{border-inline:4px solid #16206b;padding:52px 50px 50px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start}
h1{line-height:.92!important}h1 span{display:block;width:max-content}.t svg{height:80px}`;

const peramban = await chromium.launch();
await Promise.all(HALAMAN.filter((h) => h.jenis !== '404').flatMap((h) => [0, 1].map(async (b) => {
  const nama = namaOg(h, b);
  if (pilih.length && !pilih.includes(nama)) return;
  const p = await peramban.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('http://localhost:8000/404.html');
  await p.evaluate(async ([svg, baris, gaya]) => {
    document.body.innerHTML = `<div id=o><div class=s><b>+</b><b>−</b></div><div class=t><h1>${baris.map((x) => `<span>${x}</span>`).join('')}</h1>${svg}</div><div class=s><b>×</b><b>÷</b></div></div>`;
    const lembar = new CSSStyleSheet();
    lembar.replaceSync(gaya);
    document.adoptedStyleSheets = [lembar];
    await document.fonts.ready;
    const h1 = document.querySelector('h1');
    h1.style.fontSize = '100px';
    const lebar = Math.max(...[...h1.children].map((x) => x.offsetWidth));
    h1.style.fontSize = `${Math.min((100 * 542) / lebar, 400 / (h1.children.length * 0.92))}px`;
  }, [logo, h.og[b], GAYA]);
  await p.waitForTimeout(200);
  await p.screenshot({ path: `public/og/${nama}.png` });
})));
await peramban.close();

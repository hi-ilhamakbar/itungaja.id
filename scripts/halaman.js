// One list drives the head, menu, footer, home page list and sitemap. Page text lives in each file's <main>.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

const SITUS = 'https://itungaja.id';
const KURS = 'https://api.coinbase.com https://open.er-api.com';
const TANGGAL = '2026-12-24';

// url, label, title, desc and og hold [Indonesian, English]. og is the preview headline, one item per line.
export const HALAMAN = [
  {
    og_nama: ['beranda', 'en-home'], jenis: 'beranda', url: ['/', '/en/'], label: ['Beranda', 'Home'], og: [['Itung aja', 'dulu, baru', 'beli.'], ['Do the', 'maths before', 'you buy.']],
    title: ['itungaja: Rumus, Trik, dan Kalkulator Online', 'itungaja: Formulas, Maths Tricks and Online Calculators'],
    desc: ['Kalkulator ilmiah, keuangan, kurs, grafik, pajak IMEI, dan lainnya. Gratis, tanpa akun, dan setiap hasil bisa dicek langkahnya.', 'Scientific, financial, currency, graphing and IMEI tax calculators and more. Free, no account needed, with steps you can check.'],
  },
  {
    grup: 0, js: 'kalkulator', url: ['/kalkulator-saku/', '/en/pocket-calculator/'], label: ['Saku', 'Pocket'], og: [['Kalkulator', 'saku.'], ['Pocket', 'calculator.']],
    title: ['Kalkulator Saku Online: Ringkas untuk Hitungan Cepat', 'Pocket Calculator Online for Quick Everyday Sums'],
    desc: ['Kalkulator sederhana dengan tombol besar untuk belanja dan transaksi cepat. Ada persen untuk diskon dan pajak, langsung jalan di HP.', 'A simple calculator with large keys for shopping and quick sums. Percent works for discounts and tax, right on your phone.'],
    ringkas: ['Tombol besar untuk belanja dan hitungan cepat.', 'Large keys for shopping and quick sums.'],
  },
  {
    grup: 0, cepat: true, js: 'kalkulator', url: ['/kalkulator-ilmiah/', '/en/scientific-calculator/'], label: ['Ilmiah', 'Scientific'], og: [['Kalkulator', 'ilmiah.'], ['Scientific', 'calculator.']], kategori: 'EducationalApplication',
    title: ['Kalkulator Ilmiah Online: Sin, Cos, Log, Permutasi', 'Scientific Calculator Online: Trig, Logs, nPr and nCr'],
    desc: ['Kalkulator scientific lengkap: sin cos tan, log, ln, pangkat, akar, faktorial, permutasi, kombinasi, pi, e, phi, serta mode DEG, RAD, dan GRAD.', 'Full scientific calculator: trig, logs, powers, roots, factorials, permutations, combinations, pi, e, phi, with DEG, RAD and GRAD modes.'],
    ringkas: ['Sin, cos, tan, log, ln, pangkat, permutasi, dan kombinasi.', 'Trig, logs, powers, permutations and combinations.'],
  },
  {
    grup: 0, js: 'plot', url: ['/kalkulator-grafik/', '/en/graphing-calculator/'], label: ['Grafik', 'Graphing'], og: [['Kalkulator', 'grafik', 'fungsi.'], ['Graphing', 'calculator.']], kategori: 'EducationalApplication',
    title: ['Kalkulator Grafik Fungsi: Akar, Puncak, Integral', 'Graphing Calculator: Plot Functions, Roots, Integrals'],
    desc: ['Gambar sampai tiga fungsi sekaligus. Cari titik potong, titik puncak, turunan, dan luas di bawah kurva langsung di browser.', 'Plot up to three functions at once. Find roots, turning points, intersections, derivatives and integrals in your browser.'],
    ringkas: ['Gambar fungsi, cari akar, puncak, turunan, dan integral.', 'Plot functions and find roots, turning points and integrals.'],
  },
  {
    grup: 0, js: 'program-ui', url: ['/kalkulator-program/', '/en/programmable-calculator/'], label: ['Program', 'Programmable'], og: [['Kalkulator', 'yang bisa', 'diprogram.'], ['Programmable', 'calculator.']], kategori: 'EducationalApplication',
    title: ['Kalkulator Program: Simpan Rumus dan Skrip BASIC', 'Programmable Calculator: Save Formulas in BASIC'],
    desc: ['Tulis rumus atau skrip berulang dengan bahasa mirip BASIC, simpan di browser, lalu jalankan kapan saja dengan angka baru.', 'Write formulas or loops in a small BASIC-like language, save them in your browser and run them again with new numbers.'],
    ringkas: ['Simpan rumus atau skrip, jalankan lagi dengan angka baru.', 'Save a formula or script and run it with new numbers.'],
  },
  {
    grup: 0, js: 'cetak', url: ['/kalkulator-cetak/', '/en/printing-calculator/'], label: ['Cetak struk', 'Printing'], og: [['Kalkulator', 'cetak', 'struk.'], ['Printing', 'calculator.']], kategori: 'BusinessApplication',
    title: ['Kalkulator Cetak Struk untuk Toko dan Pembukuan', 'Printing Calculator with Paper Tape for Shops'],
    desc: ['Catat setiap hitungan ke pita struk, tambahkan diskon atau pajak, lalu cetak ke kertas 58 mm atau 80 mm sebagai bukti pembukuan.', 'Record every sum on a paper tape, add discounts or tax, and print it on 58 mm or 80 mm receipt paper for your records.'],
    ringkas: ['Catat tiap hitungan, lalu cetak ke kertas struk.', 'Record each sum and print it on receipt paper.'],
  },
  {
    grup: 1, cepat: true, js: 'kurs-dunia', connect: KURS, url: ['/kalkulator-kurs/', '/en/currency-converter/'], label: ['Kurs', 'Currency'], og: [['Kalkulator', 'kurs', 'dunia.'], ['Currency', 'converter.']], kategori: 'FinanceApplication',
    title: ['Kalkulator Kurs Mata Uang Dunia Terbaru', 'Currency Converter with Live World Exchange Rates'],
    desc: ['Bandingkan sampai 10 mata uang sekaligus dari 150 lebih mata uang dunia. Kurs pasar terbaru untuk rupiah, dolar, ringgit, euro, yen, dan lainnya.', 'Compare up to 10 currencies at once from more than 150 worldwide, at the latest market rates. Rupiah, dollar, ringgit, euro, yen and more.'],
    ringkas: ['Bandingkan sampai 10 mata uang dengan kurs terbaru.', 'Compare up to 10 currencies at the latest rates.'],
  },
  {
    grup: 1, js: 'keuangan-ui', url: ['/kalkulator-keuangan/', '/en/financial-calculator/'], label: ['Keuangan', 'Financial'], og: [['Kalkulator', 'keuangan.'], ['Financial', 'calculator.']], kategori: 'FinanceApplication',
    title: ['Kalkulator Keuangan: Cicilan, Bunga, Investasi, NPV', 'Financial Calculator: Loans, Interest, Investing, NPV'],
    desc: ['Hitung cicilan anuitas, flat, dan menurun, bunga majemuk, hasil investasi rutin, NPV, IRR, titik impas, dan proyeksi laba usaha.', 'Work out loan instalments, compound interest, regular investing, NPV, IRR, break-even and a business profit projection.'],
    ringkas: ['Cicilan, bunga, investasi, arus kas, dan proyeksi usaha.', 'Loans, interest, investing, cash flow and projections.'],
  },
  {
    grup: 1, cepat: true, og_nama: ['pajak-imei', 'en-imei-tax'], js: 'imei', connect: KURS, url: ['/pajak-imei/', '/en/imei-tax/'], label: ['Pajak IMEI', 'IMEI tax'], og: [['Hitung', 'pajak', 'IMEI.'], ['IMEI', 'tax', 'calculator.']], kategori: 'FinanceApplication',
    title: ['Kalkulator Pajak IMEI: Hitung Biaya Daftar HP Luar Negeri', 'Indonesia IMEI Tax Calculator for Phones Bought Abroad'],
    desc: ['Hitung pajak IMEI HP dari luar negeri: bea masuk 10%, PPN 11%, dan pembebasan US$500. Lengkap dengan rumus, contoh, dan syarat daftar di Bea Cukai.', "Work out Indonesia's IMEI tax on a phone from abroad: 10% import duty, 11% VAT and the US$500 allowance. With formula, examples and registration rules."],
    ringkas: ['Bea masuk dan PPN untuk HP dari luar negeri.', 'Import duty and VAT on a phone bought abroad.'],
  },
  {
    grup: 2, cepat: true, js: 'pindai', connect: "'self'", wasm: true, url: ['/pindai-soal/', '/en/maths-problem-scanner/'], label: ['Pindai soal', 'Scan a problem'], og: [['Foto soal,', 'lihat', 'langkahnya.'], ['Scan it,', 'see the', 'steps.']], kategori: 'EducationalApplication',
    title: ['Pindai Soal Matematika: Jawaban dengan Langkahnya', 'Maths Problem Scanner with Step-by-Step Answers'],
    desc: ['Foto soal hitungan atau persamaan dengan kamera, lalu lihat jawabannya langkah demi langkah. Foto diproses di perangkatmu, tidak dikirim.', 'Take a photo of a sum or equation and see the answer worked out step by step. The photo is processed on your device and never sent.'],
    ringkas: ['Foto soal hitungan, lihat jawaban dan langkahnya.', 'Photograph a sum and see the answer with its steps.'],
  },
  {
    grup: 2, og_nama: ['zona-waktu', 'en-time-zones'], js: 'zona', connect: "'self'", url: ['/konversi-zona-waktu/', '/en/time-zone-converter/'], label: ['Zona waktu', 'Time zones'], og: [['Konversi', 'zona', 'waktu.'], ['Time', 'zone', 'converter.']],
    title: ['Konversi Zona Waktu Dunia: Kota dan Kode Bandara', 'Time Zone Converter for World Cities and Airport Codes'],
    desc: ['Ubah jam antar kota dan bandara di seluruh dunia. Cari nama kota atau kode IATA, bandingkan sampai 10 lokasi, format 12 atau 24 jam, lengkap dengan UTC.', 'Convert the time between cities and airports worldwide. Search a city or IATA code, compare up to 10 places, 12 or 24-hour format, with UTC offsets.'],
    ringkas: ['Bandingkan jam sampai 10 kota atau bandara.', 'Compare the time in up to 10 cities or airports.'],
  },
  {
    jenis: '404', url: ['/404.html', '/en/404.html'], og_nama: ['beranda', 'en-home'], og: [['Itung aja', 'dulu, baru', 'beli.'], ['Do the', 'maths before', 'you buy.']],
    title: ['Halaman tidak ditemukan | itungaja', 'Page not found | itungaja'],
    desc: ['Halaman yang kamu cari tidak ada di itungaja.', 'The page you are looking for is not on itungaja.'],
  },
];
const GRUP = [['Kalkulator', 'Calculators'], ['Uang', 'Money'], ['Alat lain', 'Other tools']];
const LAIN = [[['/#trik', '/en/#trik'], ['Trik hitung', 'Maths tricks']], [['/#tentang', '/en/#about'], ['Tentang', 'About']]];

export const berkas = (url) => `public${url}${url.endsWith('/') ? 'index.html' : ''}`;
export const namaOg = (h, b) => h.og_nama?.[b] ?? h.url[b].replace(/^\/|\/$/g, '').replace('/', '-');
const atr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function data(h, b) {
  const url = SITUS + h.url[b];
  const inLanguage = ['id', 'en'][b];
  const graf = h.jenis === 'beranda' ? [
    { '@type': 'Organization', '@id': `${SITUS}/#organisasi`, name: 'itungaja', url: `${SITUS}/`, logo: `${SITUS}/apple-touch-icon.png` },
    { '@type': 'WebSite', name: 'itungaja', alternateName: 'itungaja.id', url, inLanguage, publisher: { '@id': `${SITUS}/#organisasi` } },
  ] : [
    { '@type': 'WebApplication', name: h.og[b].join(' ').replace(/\.$/, ''), url, description: h.desc[b], applicationCategory: h.kategori ?? 'UtilitiesApplication', operatingSystem: 'Any', inLanguage, dateModified: TANGGAL, offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' } },
    { '@type': 'BreadcrumbList', itemListElement: [HALAMAN[0], h].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.label[b], item: SITUS + x.url[b] })) },
  ];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graf }, null, 2);
}

function halaman(h, b, main) {
  const hilang = h.jenis === '404';
  const kini = (x) => (x === h ? ' aria-current="page"' : '');
  const tautan = (x) => `<a href="${x.url[b]}"${kini(x)}>${x.label[b]}</a>`;
  const kepala = [
    '<meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'${h.wasm ? " 'wasm-unsafe-eval'" : ''}; style-src 'self'; font-src 'self'; img-src 'self'; ${h.connect ? `connect-src ${h.connect}; ` : ''}form-action 'self'; base-uri 'none'">`,
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${atr(h.title[b])}</title>`,
    `<meta name="description" content="${atr(h.desc[b])}">`,
    `<meta name="robots" content="${hilang ? 'noindex' : 'index, follow, max-image-preview:large'}">`,
    ...(hilang ? [] : [
      `<link rel="canonical" href="${SITUS}${h.url[b]}">`,
      `<link rel="alternate" hreflang="id" href="${SITUS}${h.url[0]}">`,
      `<link rel="alternate" hreflang="en" href="${SITUS}${h.url[1]}">`,
      `<link rel="alternate" hreflang="x-default" href="${SITUS}${h.url[0]}">`,
      `<meta property="og:url" content="${SITUS}${h.url[b]}">`,
    ]),
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="itungaja">',
    `<meta property="og:locale" content="${['id_ID', 'en_GB'][b]}">`,
    ...(hilang ? [] : [`<meta property="og:locale:alternate" content="${['en_GB', 'id_ID'][b]}">`]),
    `<meta property="og:title" content="${atr(h.title[b])}">`,
    `<meta property="og:description" content="${atr(h.desc[b])}">`,
    `<meta property="og:image" content="${SITUS}/og/${namaOg(h, b)}.png">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="itungaja: ${h.og[b].join(' ')}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="theme-color" content="#ffffff">',
    '<link rel="icon" href="/favicon.ico" sizes="32x32">',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    '<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="stylesheet" href="/css/style.css">',
    '<script type="module" src="/js/situs.js"></script>',
    ...(h.js ? [`<script type="module" src="/js/${h.js}.js"></script>`] : []),
    ...(hilang ? [] : [`<script type="application/ld+json">\n${data(h, b)}\n  </script>`]),
  ];
  const menu = GRUP.map((nama, g) => {
    const isi = HALAMAN.filter((x) => x.grup === g).map(tautan);
    if (g === 2) isi.push(...LAIN.map(([url, label]) => `<a href="${url[b]}">${label[b]}</a>`));
    return `        <div>\n          <p>${nama[b]}</p>\n${isi.map((x) => `          ${x}\n`).join('')}        </div>`;
  }).join('\n');
  const lawan = hilang ? HALAMAN[0].url[1 - b] : h.url[1 - b];
  return `<!doctype html>
<html lang="${['id', 'en'][b]}">
<head>
${kepala.map((x) => `  ${x}`).join('\n')}
</head>
<body>
  <a class="lompat" href="#isi">${['Langsung ke isi', 'Skip to content'][b]}</a>
  <p class="jam" role="timer">${['Waktu saat ini', 'Current time'][b]}: <span class="jam-angka" id="jam-angka">--:--:--</span> <span id="jam-utc">(UTC)</span></p>
  <header class="kepala">
    <a href="${HALAMAN[0].url[b]}"><img src="/logo.svg" width="123" height="36" alt="${['itungaja, ke beranda', 'itungaja, home'][b]}"></a>
    <nav class="cepat" aria-label="${['Menu cepat', 'Quick menu'][b]}">
${HALAMAN.filter((x) => x.cepat).map((x) => `      ${tautan(x)}\n`).join('')}    </nav>
    <details class="menu" id="menu">
      <summary>Menu</summary>
      <nav aria-label="${['Semua menu', 'All tools'][b]}">
${menu}
      </nav>
    </details>
    <a class="bahasa" href="${lawan}" hreflang="${['en', 'id'][b]}" lang="${['en', 'id'][b]}" aria-label="${['EN, English version', 'ID, versi bahasa Indonesia'][b]}"><img src="/flag-${['en', 'id'][b]}.svg" width="24" height="16" alt="">${['EN', 'ID'][b]}</a>
  </header>
  ${main}
  <footer class="kaki">
    <p>© <span id="tahun">2026</span> itungaja.id. ${['Hasil hitungan di sini perkiraan, bukan tagihan resmi.', 'Results here are estimates, not an official bill.'][b]}</p>
  </footer>
</body>
</html>
`;
}

const daftar = (b) => GRUP.map((nama, g) => `        <h3 class="grup">${nama[b]}</h3>
        <ul class="daftar-alat">
${HALAMAN.filter((x) => x.grup === g).map((x) => `          <li><a href="${x.url[b]}"><strong>${x.og[b].join(' ').replace(/\.$/, '')}</strong>${x.ringkas[b]}</a></li>\n`).join('')}        </ul>`).join('\n');

/** Returns every generated file as [path, content]. */
export function susunSemua() {
  const hasil = HALAMAN.flatMap((h) => [0, 1].map((b) => {
    const jalur = berkas(h.url[b]);
    let main = /<main[\s\S]*<\/main>/.exec(existsSync(jalur) ? readFileSync(jalur, 'utf8') : '')?.[0];
    if (!main) throw new Error(`${jalur} needs a <main id="isi"> element first`);
    if (h.jenis === 'beranda') main = main.replace(/(<!-- daftar -->)[\s\S]*?\s*(<!-- \/daftar -->)/, (_, a, z) => `${a}\n${daftar(b)}\n        ${z}`);
    return [jalur, halaman(h, b, main)];
  }));
  const url = HALAMAN.filter((h) => h.jenis !== '404').flatMap((h) => h.url.map((u) => `  <url>
    <loc>${SITUS}${u}</loc>
    <lastmod>${TANGGAL}</lastmod>
${[['id', 0], ['en', 1], ['x-default', 0]].map(([l, i]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${SITUS}${h.url[i]}"/>\n`).join('')}  </url>\n`));
  hasil.push(['public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${url.join('')}</urlset>\n`]);
  return hasil;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [jalur, isi] of susunSemua()) {
    mkdirSync(dirname(jalur), { recursive: true });
    writeFileSync(jalur, isi);
  }
}

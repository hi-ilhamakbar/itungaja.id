import { format, GalatHitung, nilaiPohon, pastikan, urai } from './mesin.js';

const HURUF = [...'abcdfghijklmnopqrstuvwxyz'];
const URUTAN = { '+': 1, '-': 1, '*': 2, '/': 2, mod: 2, P: 3, C: 3, neg: 4, '^': 5 };
const SIMBOL = { '*': '×', '/': '÷', '-': '−' };
const tidakBisa = () => { throw new GalatHitung('jenis'); };

const FUNGSI_TEKS = /^(?:a?(?:sin|cos|tan)h?|log|sqrt|cbrt|root|mod|abs)$/i;

/** Repairs what OCR usually gets wrong in printed maths, and drops the words around a problem. */
export function bersihkan(teks) {
  // OCR often glues the question number to the sum: "1. 125 + 4" becomes "1.125+4".
  // Lines numbered 1, 2, 3 in a row give it away, so there the number goes even without a space.
  const mentah = teks.normalize('NFC').split('\n').filter((b) => /\d/.test(b));
  const nomor = mentah.map((b) => Number(/^\s*(\d{1,2})\s*[.)]/.exec(b)?.[1]));
  const berurut = nomor.map((n, i) => n > 0 && (nomor[i + 1] === n + 1 || nomor[i - 1] === n - 1));
  return mentah.map((b, i) => (berurut[i] ? b.replace(/^\s*\d{1,2}\s*[.)]/, '') : b)
    // A small raised 2 is often read as another mark, right after the letter and before an operator.
    .replace(/(?<![a-z])([a-z])[>*°¥"'“”‘’?®]+\s*(?=[-−–+=])/gi, '$1^2 ')
    .replace(/[“”"'`|_]/g, ' ')
    .replace(/^\s*(?:\d+[.)]|[a-z][.)])\s+(?=\S)/i, '') // question number
    // Of the parts between words, the longest one with a digit is the problem.
    .replace(/\p{L}{3,}/gu, (k) => (FUNGSI_TEKS.test(k) ? k : '\n'))
    .split('\n').filter((p) => /\d/.test(p)).reduce((x, p) => (p.length > x.length ? p : x), '')
    .replace(/(\d)\s*[xX]\s*(?=\d)|([\d)])\s+[xX]\s+(?=[\d(])/g, '$1$2 × ') // a times sign reads as x
    .replace(/(?<![a-z])([a-z])([23])(?![\d.,])/gi, '$1^$2') // lost superscript: x2 means x²
    .replace(/(\d)[oO](?=\d|\b)/g, '$10')
    .replace(/^[\s:;,.]+|[?!.,:;\s]+$/g, '')
    .replace(/\s+/g, ' ')).filter(Boolean).join('\n');
}

export function tulis(n, lokal) {
  const f = (x) => tulis(x, lokal);
  const bungkus = (x, perlu) => (perlu ? `(${f(x)})` : f(x));
  const derajat = (x) => (x.t === 'b' ? URUTAN[x.op] ?? 0 : (x.t === 'u' && x.op === '-') || (x.t === 'n' && x.v < 0) ? URUTAN.neg : 9);
  if (n.t === 'n') return format(n.v, lokal);
  if (n.t === 'v') return n.nama;
  if (n.t === 'f') return n.nama === 'sqrt' ? `√(${f(n.arg[0])})` : `${n.nama}(${n.arg.map(f).join('; ')})`;
  if (n.t === 'u') return n.op === '-' ? `−${bungkus(n.a, derajat(n.a) <= URUTAN.neg)}` : `${bungkus(n.a, derajat(n.a) < 9)}${n.op}`;
  const d = URUTAN[n.op] ?? 0;
  if (n.op === '^') return `${bungkus(n.a, derajat(n.a) <= d)}^${bungkus(n.b, derajat(n.b) < 9)}`;
  const kiri = bungkus(n.a, derajat(n.a) < d);
  const kanan = bungkus(n.b, derajat(n.b) <= d || derajat(n.b) === URUTAN.neg);
  if (n.op === '*' && n.a.t === 'n' && (n.b.t === 'v' || (n.b.t === 'b' && n.b.op === '^' && n.b.a.t === 'v'))) return `${kiri}${kanan}`;
  return `${kiri} ${SIMBOL[n.op] ?? n.op} ${kanan}`;
}

const variabel = (n, isi = new Set()) => {
  if (n.t === 'v' && HURUF.includes(n.nama)) isi.add(n.nama);
  [n.a, n.b, ...(n.arg ?? [])].forEach((x) => x && variabel(x, isi));
  return isi;
};

// Next operation by school order: innermost brackets, powers, times and divide, then plus and minus.
function berikutnya(n, dalam = 0, jalur = []) {
  const di = dalam + (n.kurung ? 1 : 0);
  const anak = n.t === 'f' ? n.arg.map((x, i) => [x, ['arg', i]]) : [[n.a, ['a']], [n.b, ['b']]].filter(([x]) => x);
  const calon = anak.map(([x, k]) => berikutnya(x, di + (n.t === 'f' ? 1 : 0), [...jalur, ...k])).filter(Boolean);
  const angka = (x) => x.t === 'n' || (x.t === 'v' && !HURUF.includes(x.nama));
  const persen = (x) => x.t === 'u' && x.op === '%' && angka(x.a);
  const siap = n.t !== 'n' && n.t !== 'v' && anak.every(([x], i) => angka(x) || (i === 1 && '+-'.includes(n.op) && persen(x)));
  if (siap) calon.push({ n, jalur, bobot: di * 10 + (n.t === 'b' ? URUTAN[n.op] ?? 0 : n.op === '-' ? URUTAN.neg : 6) });
  // A percentage added to a number belongs to that sum, so it is not worked out alone.
  const utuh = siap && n.b && persen(n.b) ? calon.filter((c) => c.n !== n.b) : calon;
  return utuh.reduce((a, c) => (!a || c.bobot > a.bobot ? c : a), null);
}
function ganti(n, [k, ...sisa], baru) {
  if (!k && k !== 0) return baru;
  if (k === 'arg') return { ...n, arg: n.arg.map((x, i) => (i === sisa[0] ? ganti(x, sisa.slice(1), baru) : x)) };
  return { ...n, [k]: ganti(n[k], sisa, baru) };
}

function pecahan(x) {
  if (Number.isInteger(x)) return null;
  for (let q = 2; q <= 1000; q += 1) {
    const p = Math.round(x * q);
    if (Math.abs(x - p / q) < 1e-12 * Math.max(1, Math.abs(x))) return `${p}/${q}`.replace('-', '−');
  }
  return null;
}

function aritmetika(pohon, lokal, t) {
  const f = (x) => format(x, lokal);
  const langkah = [{ judul: t('Tulis soalnya', 'Write the problem'), isi: tulis(pohon, lokal) }];
  let kini = pohon;
  for (let k = 0; k < 100; k += 1) {
    const c = berikutnya(kini);
    if (!c) break;
    const v = pastikan(nilaiPohon(c.n, new Map(), 'deg'));
    const awal = tulis(c.n, lokal);
    kini = ganti(kini, c.jalur, { t: 'n', v });
    // Turning −(5) into −5 changes nothing worth showing.
    if (awal.replace(/[()]/g, '') === f(v)) continue;
    langkah.push({ judul: `${t('Hitung', 'Work out')} ${awal} = ${f(v)}`, isi: kini.t === 'n' ? '' : tulis(kini, lokal) });
  }
  const v = pastikan(nilaiPohon(kini, new Map(), 'deg'));
  const p = pecahan(v);
  return { langkah, jawaban: f(v) + (p ? ` = ${p}` : '') };
}

// Coefficients [constant, x, x²] of an expression in one variable.
function polinom(n) {
  const buat = (a, b, c = 0) => [a, b, c];
  if (n.t === 'n') return buat(n.v, 0);
  if (n.t === 'v') return HURUF.includes(n.nama) ? buat(0, 1) : buat(nilaiPohon(n), 0);
  if (n.t === 'u' && n.op === '-') return polinom(n.a).map((x) => -x);
  if (n.t !== 'b' || !variabel(n).size) return variabel(n).size ? tidakBisa() : buat(nilaiPohon(n, new Map(), 'deg'), 0);
  const a = polinom(n.a);
  if (n.op === '^') {
    if (variabel(n.b).size) return tidakBisa();
    const p = nilaiPohon(n.b);
    if (p === 0) return buat(1, 0);
    if (p === 1) return a;
    return p === 2 ? kali(a, a) : tidakBisa();
  }
  const b = polinom(n.b);
  if (n.op === '+') return a.map((x, i) => x + b[i]);
  if (n.op === '-') return a.map((x, i) => x - b[i]);
  if (n.op === '*') return kali(a, b);
  if (n.op === '/' && !b[1] && !b[2]) return b[0] ? a.map((x) => x / b[0]) : (() => { throw new GalatHitung('nol'); })();
  return tidakBisa();
}
function kali(a, b) {
  const h = [0, 0, 0, 0, 0];
  a.forEach((x, i) => b.forEach((y, j) => { h[i + j] += x * y; }));
  return h[3] || h[4] ? tidakBisa() : h.slice(0, 3);
}

function tulisPolinom([c, b, a], x, lokal) {
  const suku = [[a, `${x}²`], [b, x], [c, '']].filter(([k]) => k);
  if (!suku.length) return '0';
  return suku.map(([k, s], i) => {
    const besar = Math.abs(k);
    const angka = besar === 1 && s ? s : format(besar, lokal) + s;
    return i ? `${k < 0 ? '−' : '+'} ${angka}` : `${k < 0 ? '−' : ''}${angka}`;
  }).join(' ');
}

function persamaan(kiri, kanan, lokal, t) {
  const f = (v) => format(v, lokal);
  const nama = [...new Set([...variabel(kiri), ...variabel(kanan)])];
  const langkah = [{ judul: t('Tulis soalnya', 'Write the problem'), isi: `${tulis(kiri, lokal)} = ${tulis(kanan, lokal)}` }];
  if (!nama.length) {
    const [a, b] = [kiri, kanan].map((n) => pastikan(nilaiPohon(n, new Map(), 'deg')));
    langkah.push({ judul: t('Hitung kedua ruas', 'Work out both sides'), isi: `${f(a)} ; ${f(b)}` });
    return { langkah, jawaban: Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a)) ? t('Benar', 'True') : t('Salah', 'False') };
  }
  if (nama.length > 1) tidakBisa();
  const x = nama[0];
  const [L, R] = [polinom(kiri), polinom(kanan)];
  const rapi = `${tulisPolinom(L, x, lokal)} = ${tulisPolinom(R, x, lokal)}`;
  if (rapi !== langkah[0].isi.replace(/\^2/g, '²')) langkah.push({ judul: t('Sederhanakan kedua ruas', 'Simplify both sides'), isi: rapi });
  const [c, b, a] = L.map((v, i) => { const s = v - R[i]; return Math.abs(s) < 1e-12 * Math.max(1, Math.abs(v)) ? 0 : s; });
  const jawab = (v) => `${x} = ${f(v)}${pecahan(v) ? ` = ${pecahan(v)}` : ''}`;
  const periksa = (v) => {
    const isi = [kiri, kanan].map((n) => f(Number(nilaiPohon(n, new Map([[x, v]]), 'deg').toPrecision(10))));
    langkah.push({ judul: `${t('Periksa: masukkan', 'Check: substitute')} ${x} = ${f(v)}`, isi: isi.join(' = ') });
  };
  if (!a) {
    if (!b) return { langkah, jawaban: c ? t('Tidak ada jawaban', 'No solution') : t(`Benar untuk semua nilai ${x}`, `True for every value of ${x}`) };
    langkah.push({ judul: t(`Kumpulkan ${x} di kiri dan angka di kanan`, `Collect ${x} on the left and numbers on the right`), isi: `${tulisPolinom([0, b, 0], x, lokal)} = ${f(-c)}` });
    const v = -c / b || 0;
    if (b !== 1) langkah.push({ judul: t(`Bagi kedua ruas dengan ${f(b)}`, `Divide both sides by ${f(b)}`), isi: jawab(v) });
    periksa(v);
    return { langkah, jawaban: jawab(v) };
  }
  langkah.push({ judul: t('Pindahkan semua suku ke kiri', 'Move every term to the left'), isi: `${tulisPolinom([c, b, a], x, lokal)} = 0` });
  langkah.push({ judul: t('Catat koefisiennya', 'Note the coefficients'), isi: `a = ${f(a)}, b = ${f(b)}, c = ${f(c)}` });
  const D = b * b - 4 * a * c;
  const kurung = (v) => (v < 0 ? `(${f(v)})` : f(v));
  langkah.push({ judul: t('Hitung diskriminan D = b² − 4ac', 'Work out the discriminant D = b² − 4ac'), isi: `${kurung(b)}² − 4 × ${kurung(a)} × ${kurung(c)} = ${f(D)}` });
  if (D < 0) return { langkah, jawaban: t('Tidak ada jawaban bilangan real, karena D negatif', 'No real solution, because D is negative') };
  langkah.push({ judul: t(`Pakai rumus ${x} = (−b ± √D) ÷ 2a`, `Use ${x} = (−b ± √D) ÷ 2a`), isi: `${x} = (${f(-b || 0)} ± ${f(Math.sqrt(D))}) ÷ ${f(2 * a)}` });
  const akar = [...new Set([(-b + Math.sqrt(D)) / (2 * a) || 0, (-b - Math.sqrt(D)) / (2 * a) || 0])];
  akar.forEach(periksa);
  return { langkah, jawaban: akar.map(jawab).join(t(' atau ', ' or ')) };
}

/** Solves one line: arithmetic, or a linear or quadratic equation in one unknown. `t` picks the language. */
export function selesaikan(baris, lokal, t) {
  const soal = baris.replace(/=\s*$/, '');
  const ruas = soal.split('=');
  if (ruas.length > 2) tidakBisa();
  const pohon = ruas.map((r) => urai(r, { lokal, variabel: HURUF }));
  if (pohon.length === 2) return persamaan(...pohon, lokal, t);
  return variabel(pohon[0]).size ? tidakBisa() : aritmetika(pohon[0], lokal, t);
}

import { lokal, pesanGalat, t } from './bahasa.js';
import { akarFungsi, ekstrem, integral, turunan } from './grafik.js';
import { format, hitung, nilaiPohon, urai } from './mesin.js';

const $ = (s) => document.querySelector(s);
const kanvas = $('#grafik');
const ctx = kanvas.getContext('2d');
const form = $('#form-grafik');
const WARNA = ['#2f43c8', '#c8102e', '#b87400'];
const PUTUS = [[], [10, 5], [2, 4]];
const NAMA = ['f', 'g', 'h'];
const AWAL = { x0: -10, x1: 10, y0: -7, y1: 7 };
let lihat = { ...AWAL };
let fungsi = [];
let sorot = null;
let tunda;

const f4 = (x) => (Number.isFinite(x) ? format(Math.abs(x) < 1e-8 ? 0 : Number(x.toPrecision(6)), lokal) : t('tidak ada', 'undefined'));

function buatFungsi(teks) {
  const pohon = urai(teks.replace(/^\s*(?:y|[fgh]\(x\))\s*=/i, ''), { lokal, variabel: ['x'] });
  const sudut = form.elements.sudut.value;
  const nilai = new Map();
  const f = (x) => {
    nilai.set('x', x);
    try {
      const y = nilaiPohon(pohon, nilai, sudut);
      return Number.isFinite(y) ? y : NaN;
    } catch (e) {
      if (e.kode === 'nama') throw e;
      return NaN;
    }
  };
  f(1);
  return f;
}

function bacaFungsi() {
  fungsi = NAMA.map((n) => {
    const input = form.elements[n];
    const galat = $(`#${n}-galat`);
    let f = null;
    galat.hidden = true;
    if (input.value.trim()) {
      try { f = buatFungsi(input.value); } catch (e) { galat.textContent = pesanGalat(e); galat.hidden = false; }
    }
    input.setAttribute('aria-invalid', String(!galat.hidden));
    return f;
  });
}

const keX = (x) => ((x - lihat.x0) / (lihat.x1 - lihat.x0)) * kanvas.clientWidth;
const keY = (y) => ((lihat.y1 - y) / (lihat.y1 - lihat.y0)) * kanvas.clientHeight;
const dariX = (px) => lihat.x0 + (px / kanvas.clientWidth) * (lihat.x1 - lihat.x0);

function langkahKisi(rentang, piksel) {
  const kasar = (rentang / piksel) * 70;
  const p = 10 ** Math.floor(Math.log10(kasar));
  return p * [1, 2, 5, 10].find((k) => k * p >= kasar);
}

function gambar() {
  const [w, h] = [kanvas.clientWidth, kanvas.clientHeight];
  const dpr = devicePixelRatio || 1;
  kanvas.width = Math.round(w * dpr);
  kanvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = '13px Archivo, Arial, sans-serif';
  const garis = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const sumbuX = Math.min(Math.max(keY(0), 0), h);
  const sumbuY = Math.min(Math.max(keX(0), 0), w);

  ctx.lineWidth = 1;
  ctx.fillStyle = '#4a5180';
  const [sx, sy] = [langkahKisi(lihat.x1 - lihat.x0, w), langkahKisi(lihat.y1 - lihat.y0, h)];
  for (let i = Math.ceil(lihat.x0 / sx); i * sx <= lihat.x1; i += 1) {
    ctx.strokeStyle = '#e4e6f1';
    garis(keX(i * sx), 0, keX(i * sx), h);
    const teks = f4(i * sx);
    ctx.textAlign = 'center';
    if (i && keX(i * sx) > 20 && keX(i * sx) < w - 20) ctx.fillText(teks, keX(i * sx), Math.min(sumbuX + 16, h - 6));
  }
  for (let i = Math.ceil(lihat.y0 / sy); i * sy <= lihat.y1; i += 1) {
    ctx.strokeStyle = '#e4e6f1';
    garis(0, keY(i * sy), w, keY(i * sy));
    const kanan = sumbuY > 50;
    ctx.textAlign = kanan ? 'right' : 'left';
    if (i && keY(i * sy) > 12 && keY(i * sy) < h - 22) ctx.fillText(f4(i * sy), sumbuY + (kanan ? -6 : 6), keY(i * sy) + 4);
  }
  ctx.strokeStyle = '#16206b';
  garis(0, keY(0), w, keY(0));
  garis(keX(0), 0, keX(0), h);

  fungsi.forEach((f, n) => {
    if (!f) return;
    ctx.strokeStyle = WARNA[n];
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.setLineDash(PUTUS[n]);
    ctx.beginPath();
    let lalu = null;
    for (let px = 0; px <= w; px += 0.5) {
      const x = dariX(px);
      const y = f(x);
      if (Number.isNaN(y)) { lalu = null; continue; }
      const py = Math.min(Math.max(keY(y), -5 * h), 6 * h);
      // A jump whose middle is not in between is an asymptote, so lift the pen.
      const tengah = lalu && Math.abs(py - lalu.py) > h / 2 ? f((x + lalu.x) / 2) : null;
      const sambung = lalu && (tengah === null || (tengah - y) * (tengah - lalu.y) <= 0) && !(Math.abs(py - lalu.py) > 4 * h && y * lalu.y < 0);
      if (sambung) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      lalu = { x, y, py };
    }
    ctx.stroke();
    ctx.setLineDash([]);
  });

  if (sorot !== null) {
    ctx.strokeStyle = '#16206b';
    ctx.lineWidth = 1;
    garis(keX(sorot), 0, keX(sorot), h);
    fungsi.forEach((f, n) => {
      const y = f?.(sorot);
      if (!Number.isFinite(y)) return;
      ctx.beginPath();
      ctx.arc(keX(sorot), keY(y), 5, 0, 2 * Math.PI);
      ctx.fillStyle = WARNA[n];
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }
  const x = sorot ?? 0;
  $('#baca-titik').textContent = [`x = ${f4(x)}`, ...fungsi.flatMap((f, n) => (f ? [`${NAMA[n]}(x) = ${f4(f(x))}`] : []))].join('   ');
}

function baris(...isi) {
  const tr = document.createElement('tr');
  tr.append(...isi.map((x, i) => {
    const el = document.createElement(i ? 'td' : 'th');
    if (!i) el.scope = 'row';
    el.textContent = x;
    return el;
  }));
  return tr;
}

function angkaIsian(nama) {
  const input = form.elements[nama];
  try {
    const x = hitung(input.value, { lokal, sudut: form.elements.sudut.value });
    input.setAttribute('aria-invalid', 'false');
    return x;
  } catch {
    input.setAttribute('aria-invalid', 'true');
    return NaN;
  }
}

function analisis() {
  const { x0, x1 } = lihat;
  const titik = (d) => (d.length ? d.slice(0, 8).join(' ; ') + (d.length > 8 ? ' …' : '') : t('tidak ada', 'none'));
  const [px, a, b] = ['titik', 'a', 'b'].map(angkaIsian);
  const isi = [];
  fungsi.forEach((f, n) => {
    if (!f) return;
    const k = `${NAMA[n]}(x)`;
    const e = ekstrem(f, x0, x1);
    isi.push(
      baris(t(`Akar ${k} = 0`, `Roots of ${k} = 0`), titik(akarFungsi(f, x0, x1).map((x) => `x = ${f4(x)}`))),
      baris(t(`Puncak ${k}`, `Maximum of ${k}`), titik(e.filter((p) => p.jenis === 'maks').map((p) => `(${f4(p.x)} ; ${f4(p.y)})`))),
      baris(t(`Lembah ${k}`, `Minimum of ${k}`), titik(e.filter((p) => p.jenis === 'min').map((p) => `(${f4(p.x)} ; ${f4(p.y)})`))),
      baris(t(`Potong sumbu y`, `Crosses the y-axis`), `${NAMA[n]}(0) = ${f4(f(0))}`),
      baris(`${NAMA[n]}(${f4(px)})`, f4(f(px))),
      baris(t(`Turunan ${NAMA[n]}′(${f4(px)})`, `Derivative ${NAMA[n]}′(${f4(px)})`), f4(turunan(f, px))),
      baris(t(`Integral ${k} dari ${f4(a)} sampai ${f4(b)}`, `Integral of ${k} from ${f4(a)} to ${f4(b)}`), f4(integral(f, a, b))),
    );
  });
  fungsi.forEach((f, i) => fungsi.slice(i + 1).forEach((g, j) => {
    if (f && g) isi.push(baris(t(`Titik potong ${NAMA[i]} dan ${NAMA[i + 1 + j]}`, `${NAMA[i]} meets ${NAMA[i + 1 + j]} at`), titik(akarFungsi((x) => f(x) - g(x), x0, x1).map((x) => `(${f4(x)} ; ${f4(f(x))})`))));
  }));
  $('#analisis').replaceChildren(...isi);
  const kepala = baris('x', ...NAMA.filter((_, n) => fungsi[n]).map((n) => `${n}(x)`));
  $('#tabel-nilai').replaceChildren(kepala, ...Array.from({ length: 11 }, (_, i) => {
    const x = Number((x0 + ((x1 - x0) * i) / 10).toPrecision(6));
    return baris(f4(x), ...fungsi.filter(Boolean).map((f) => f4(f(x))));
  }));
}

function segarkan() {
  gambar();
  clearTimeout(tunda);
  tunda = setTimeout(analisis, 200);
}
function perbesar(kali, cx = 0.5, cy = 0.5) {
  const [w, h] = [lihat.x1 - lihat.x0, lihat.y1 - lihat.y0];
  if (w * kali < 1e-6 || w * kali > 1e9) return;
  const x = lihat.x0 + w * cx;
  const y = lihat.y1 - h * cy;
  lihat = { x0: x - w * kali * cx, x1: x + w * kali * (1 - cx), y0: y - h * kali * (1 - cy), y1: y + h * kali * cy };
  segarkan();
}
function geser(dx, dy) {
  const [w, h] = [lihat.x1 - lihat.x0, lihat.y1 - lihat.y0];
  lihat = { x0: lihat.x0 + dx * w, x1: lihat.x1 + dx * w, y0: lihat.y0 + dy * h, y1: lihat.y1 + dy * h };
  segarkan();
}
function awal() {
  // Equal units on both axes, so a circle would look round.
  const rasio = kanvas.clientHeight / kanvas.clientWidth;
  lihat = { x0: AWAL.x0, x1: AWAL.x1, y0: AWAL.x0 * rasio, y1: AWAL.x1 * rasio };
  if (form.elements.sudut.value === 'deg') lihat = { x0: -360, x1: 360, y0: -4, y1: 4 };
  segarkan();
}

const jari = new Map();
kanvas.addEventListener('pointerdown', (e) => { jari.set(e.pointerId, e); kanvas.setPointerCapture(e.pointerId); });
kanvas.addEventListener('pointermove', (e) => {
  const kotak = kanvas.getBoundingClientRect();
  const lama = jari.get(e.pointerId);
  sorot = dariX(e.clientX - kotak.left);
  if (!lama) return gambar();
  if (jari.size === 2) {
    const lain = [...jari.values()].find((p) => p.pointerId !== e.pointerId);
    const jarak = (p) => Math.hypot(p.clientX - lain.clientX, p.clientY - lain.clientY) || 1;
    perbesar(jarak(lama) / jarak(e), ((e.clientX + lain.clientX) / 2 - kotak.left) / kotak.width, ((e.clientY + lain.clientY) / 2 - kotak.top) / kotak.height);
  } else geser((lama.clientX - e.clientX) / kotak.width, (e.clientY - lama.clientY) / kotak.height);
  return jari.set(e.pointerId, e);
});
for (const n of ['pointerup', 'pointercancel']) kanvas.addEventListener(n, (e) => jari.delete(e.pointerId));
kanvas.addEventListener('pointerleave', () => { if (!jari.size) { sorot = null; gambar(); } });
// Plain scrolling must keep moving the page, so only Ctrl + wheel (or a trackpad pinch) zooms.
kanvas.addEventListener('wheel', (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  const kotak = kanvas.getBoundingClientRect();
  perbesar(e.deltaY > 0 ? 1.15 : 1 / 1.15, (e.clientX - kotak.left) / kotak.width, (e.clientY - kotak.top) / kotak.height);
}, { passive: false });
kanvas.addEventListener('keydown', (e) => {
  const aksi = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
  if (aksi) geser(...aksi);
  else if (e.key === '+' || e.key === '=') perbesar(0.7);
  else if (e.key === '-') perbesar(1 / 0.7);
  else return;
  e.preventDefault();
});
$('#zoom-dekat').addEventListener('click', () => perbesar(0.7));
$('#zoom-jauh').addEventListener('click', () => perbesar(1 / 0.7));
$('#zoom-awal').addEventListener('click', awal);
form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', (e) => { bacaFungsi(); if (e.target.name === 'sudut') awal(); else segarkan(); });
new ResizeObserver(gambar).observe(kanvas);
bacaFungsi();
awal();
document.fonts.ready.then(gambar);

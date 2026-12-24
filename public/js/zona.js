import { bacaBandara, bacaKota, cariLokasi, hurufAwal, polos } from './lokasi.js';
import { bagian, keInstan, labelUtc, selisihMenit } from './zona-waktu.js';

const MAKS = 10;
const teks = {
  id: {
    lokal: 'id-ID',
    memuat: 'Mencari…',
    kosong: 'Lokasi tidak ditemukan. Coba ejaan lain atau kode IATA bandaranya.',
    gagal: 'Data lokasi gagal dimuat. Periksa koneksi, lalu coba lagi.',
    jumlah: (n) => `${n} dari ${MAKS} lokasi.`,
    penuh: `Sudah ${MAKS} lokasi. Hapus satu untuk menambah yang lain.`,
    ada: (nama) => `${nama} sudah ada di daftar.`,
    hapus: (nama) => `Hapus ${nama}`,
    jam: (nama) => `Jam di ${nama}`,
    menit: (nama) => `Menit di ${nama}`,
  },
  en: {
    lokal: 'en-GB',
    memuat: 'Searching…',
    kosong: 'No place found. Try another spelling or the airport\'s IATA code.',
    gagal: 'Could not load the place data. Check your connection and try again.',
    jumlah: (n) => `${n} of ${MAKS} places.`,
    penuh: `You have ${MAKS} places. Remove one to add another.`,
    ada: (nama) => `${nama} is already on the list.`,
    hapus: (nama) => `Remove ${nama}`,
    jam: (nama) => `Hour in ${nama}`,
    menit: (nama) => `Minute in ${nama}`,
  },
}[document.documentElement.lang];

const form = document.querySelector('#zona');
const { cari } = form.elements;
const hasil = document.querySelector('#hasil-cari');
const status = document.querySelector('#zona-status');
const daftar = document.querySelector('#daftar');
const pola = document.querySelector('#pola-lokasi');
const negara = new Intl.DisplayNames([teks.lokal], { type: 'region' });
const dua = (n) => String(n).padStart(2, '0');

let instan = Date.now();
let lokasi = [
  { nama: 'Jakarta', negara: 'ID', zona: 'Asia/Jakarta' },
  { nama: 'London', negara: 'GB', zona: 'Europe/London' },
  { nama: 'Tokyo', negara: 'JP', zona: 'Asia/Tokyo' },
];

const unduhan = new Map();
function muat(path, baca) {
  if (!unduhan.has(path)) {
    const janji = fetch(path).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    }).then(baca);
    // Forget failures so the next keystroke can retry.
    janji.catch(() => unduhan.delete(path));
    unduhan.set(path, janji);
  }
  return unduhan.get(path);
}

const labelJam = (jam) => (form.elements.format.value === '24' ? dua(jam) : `${jam % 12 || 12} ${jam < 12 ? 'AM' : 'PM'}`);
const judul = (l) => (l.kode ? `${l.nama} (${l.kode})` : l.nama);
const rincian = (l) => [l.bandara, negara.of(l.negara)].filter(Boolean).join(', ');

function segarkan() {
  [...daftar.children].forEach((baris, i) => {
    const { zona } = lokasi[i];
    const b = bagian(instan, zona);
    const [jam, menit] = baris.querySelectorAll('select');
    for (const o of jam.options) o.textContent = labelJam(Number(o.value));
    jam.value = b.jam;
    menit.value = b.menit;
    baris.querySelector('.utc').textContent = labelUtc(selisihMenit(instan, zona));
    baris.querySelector('.tanggal').textContent = new Intl.DateTimeFormat(teks.lokal, {
      timeZone: zona, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    }).format(instan);
  });
}

function gambar() {
  daftar.replaceChildren(...lokasi.map((l) => {
    const baris = pola.content.firstElementChild.cloneNode(true);
    const [jam, menit] = baris.querySelectorAll('select');
    baris.querySelector('h3').textContent = judul(l);
    baris.querySelector('.rincian').textContent = rincian(l);
    jam.append(...Array.from({ length: 24 }, (_, n) => new Option(n, n)));
    menit.append(...Array.from({ length: 60 }, (_, n) => new Option(dua(n), n)));
    jam.setAttribute('aria-label', teks.jam(judul(l)));
    menit.setAttribute('aria-label', teks.menit(judul(l)));
    baris.addEventListener('change', () => {
      instan = keInstan({ ...bagian(instan, l.zona), jam: Number(jam.value), menit: Number(menit.value) }, l.zona);
      segarkan();
    });
    const hapus = baris.querySelector('button');
    hapus.setAttribute('aria-label', teks.hapus(judul(l)));
    hapus.addEventListener('click', () => {
      lokasi = lokasi.filter((x) => x !== l);
      gambar();
      cari.focus();
    });
    return baris;
  }));
  const penuh = lokasi.length >= MAKS;
  cari.disabled = penuh;
  status.textContent = penuh ? teks.penuh : teks.jumlah(lokasi.length);
  segarkan();
}

function tutup() {
  cari.value = '';
  hasil.replaceChildren();
}

function tambah(l) {
  tutup();
  if (lokasi.some((x) => judul(x) === judul(l) && x.negara === l.negara && x.zona === l.zona)) {
    status.textContent = teks.ada(judul(l));
  } else if (lokasi.length < MAKS) {
    lokasi.push(l);
    gambar();
  }
  cari.focus();
}

async function telusuri() {
  const q = cari.value;
  if (polos(q).length < 2) {
    hasil.replaceChildren();
    status.textContent = teks.jumlah(lokasi.length);
    return;
  }
  status.textContent = teks.memuat;
  try {
    const [bandara, kota] = await Promise.all([
      muat('/data/bandara.json', bacaBandara),
      muat(`/data/kota/${hurufAwal(q)}.json`, bacaKota),
    ]);
    // A newer keystroke has taken over while the files were loading.
    if (q !== cari.value) return;
    const cocok = cariLokasi(q, bandara, kota);
    hasil.replaceChildren(...cocok.map((l) => {
      const tombol = document.createElement('button');
      const nama = document.createElement('strong');
      tombol.type = 'button';
      nama.textContent = judul(l);
      tombol.append(nama, ` ${rincian(l)}, ${labelUtc(selisihMenit(instan, l.zona))}`);
      tombol.addEventListener('click', () => tambah(l));
      const li = document.createElement('li');
      li.append(tombol);
      return li;
    }));
    status.textContent = cocok.length ? teks.jumlah(lokasi.length) : teks.kosong;
  } catch {
    if (q === cari.value) status.textContent = teks.gagal;
  }
}

cari.addEventListener('input', telusuri);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  hasil.querySelector('button')?.click();
});
form.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') tutup();
});
for (const r of form.elements.format) r.addEventListener('change', segarkan);
document.querySelector('#sekarang').addEventListener('click', () => {
  instan = Date.now();
  segarkan();
});
gambar();

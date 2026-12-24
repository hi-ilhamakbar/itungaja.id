import { bacaAngka, hitungImei } from './hitung-imei.js';
import { ambilKurs, KURS_MAKS, KURS_MIN } from './kurs.js';

const form = document.querySelector('#kalkulator');
const hasil = document.querySelector('#hasil');
const status = document.querySelector('#kurs-status');
const { harga, mata, kurs, usd, tempat } = form.elements;
const teks = {
  id: {
    lokal: 'id-ID',
    label: (kode) => `Kurs ${kode} ke rupiah`,
    awal: 'Kurs pasar dari ',
    akhir: (jam, harian) => `${harian ? ' (diperbarui harian)' : ''}, diambil ${jam}.`,
    gagal: 'Kurs otomatis gagal diambil. Isi sendiri, atau muat ulang halaman.',
  },
  en: {
    lokal: 'en-GB',
    label: (kode) => `${kode} to rupiah rate`,
    awal: 'Market rate from ',
    akhir: (jam, harian) => `${harian ? ' (updated daily)' : ''}, fetched ${jam}.`,
    gagal: 'Could not get the rate. Enter it yourself, or reload the page.',
  },
}[document.documentElement.lang];
const rupiah = new Intl.NumberFormat(teks.lokal, { maximumFractionDigits: 2 });
let kursPasar = null;
let memuat = true;

// Marks the field as invalid when its value is outside the range.
function ambil(input, min, maks) {
  const angka = bacaAngka(input.value);
  const sah = angka >= min && angka <= maks;
  const menunggu = memuat && input.value === '';
  input.setAttribute('aria-invalid', String(!sah && !menunggu));
  document.getElementById(`${input.name}-galat`).hidden = sah || menunggu;
  return sah ? angka : null;
}

function perbarui() {
  const pakaiUsd = mata.value === 'USD';
  document.querySelector('#kurs-label').textContent = teks.label(mata.value);
  document.querySelector('#isian-usd').hidden = pakaiUsd;
  const nilaiHarga = ambil(harga, 1, 10_000_000);
  const nilaiKurs = ambil(kurs, KURS_MIN, KURS_MAKS);
  const nilaiUsd = pakaiUsd ? nilaiKurs : ambil(usd, KURS_MIN, KURS_MAKS);
  const siap = nilaiHarga !== null && nilaiKurs !== null && nilaiUsd !== null;
  const nilai = siap ? hitungImei(nilaiHarga, nilaiKurs, nilaiUsd, tempat.value === 'bandara') : {};
  for (const sel of hasil.querySelectorAll('[data-nilai]')) {
    sel.textContent = siap ? rupiah.format(nilai[sel.dataset.nilai]) : '–';
  }
}

function isiKurs() {
  kurs.value = kursPasar ? rupiah.format(kursPasar[mata.value]) : '';
}

form.addEventListener('input', perbarui);
form.addEventListener('submit', (e) => e.preventDefault());
mata.addEventListener('change', () => {
  isiKurs();
  perbarui();
});
perbarui();

try {
  const data = await ambilKurs([...mata.options].map((o) => o.value));
  kursPasar = data.kurs;
  // Keep whatever the visitor typed while the rates were loading.
  if (!kurs.value) isiKurs();
  if (!usd.value) usd.value = rupiah.format(kursPasar.USD);
  const sumber = document.createElement('a');
  sumber.href = data.situs;
  sumber.rel = 'noopener';
  sumber.textContent = data.nama;
  const jam = new Date().toLocaleString(teks.lokal, { dateStyle: 'medium', timeStyle: 'short' });
  status.replaceChildren(teks.awal, sumber, teks.akhir(jam, data.harian));
} catch {
  status.textContent = teks.gagal;
}
memuat = false;
perbarui();

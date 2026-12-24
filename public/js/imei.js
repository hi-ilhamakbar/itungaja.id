import { bacaAngka, hitungImei } from './hitung-imei.js';
import { ambilKurs, KURS_MAKS, KURS_MIN } from './kurs.js';

const form = document.querySelector('#kalkulator');
const hasil = document.querySelector('#hasil');
const status = document.querySelector('#kurs-status');
const { harga, mata, kurs, usd, tempat } = form.elements;
const rupiah = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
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
  document.querySelector('#kurs-label').textContent = `Kurs ${mata.value} ke rupiah`;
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
  const jam = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  status.replaceChildren('Kurs pasar dari ', sumber, `, diambil ${jam}.`);
} catch {
  status.textContent = 'Kurs otomatis gagal diambil. Isi sendiri, atau muat ulang halaman.';
}
memuat = false;
perbarui();

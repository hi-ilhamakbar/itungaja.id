import { bacaAngka, hitungImei } from './hitung-imei.js';

const form = document.querySelector('#kalkulator');
const hasil = document.querySelector('#hasil');
const rupiah = new Intl.NumberFormat('id-ID');

// Marks the field as invalid when its value is outside the range.
function ambil(input, min, maks) {
  const angka = bacaAngka(input.value);
  const sah = angka >= min && angka <= maks;
  input.setAttribute('aria-invalid', String(!sah));
  document.getElementById(`${input.name}-galat`).hidden = sah;
  return sah ? angka : null;
}

function perbarui() {
  const harga = ambil(form.elements.harga, 1, 100_000);
  const kurs = ambil(form.elements.kurs, 1_000, 100_000);
  const siap = harga !== null && kurs !== null;
  const nilai = siap ? hitungImei(harga, kurs, form.elements.tempat.value === 'bandara') : {};
  for (const sel of hasil.querySelectorAll('[data-nilai]')) {
    sel.textContent = siap ? rupiah.format(nilai[sel.dataset.nilai]) : '–';
  }
}

form.addEventListener('input', perbarui);
form.addEventListener('submit', (e) => e.preventDefault());
// Browsers may restore typed values on reload, so sync once at start.
perbarui();

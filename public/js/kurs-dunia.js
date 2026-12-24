import { kode as bcp, lokal, pesanGalat, t } from './bahasa.js';
import { ambilKursDunia } from './kurs.js';
import { format, hitung } from './mesin.js';

const jumlah = document.querySelector('#jumlah');
const dari = document.querySelector('#dari');
const ke = document.querySelector('#ke');
const status = document.querySelector('#status');
const galat = document.querySelector('#jumlah-galat');
const isi = (n, teks) => { document.querySelector(`[data-nilai="${n}"]`).textContent = teks; };

// Codes that ISO 4217 leaves out, so browsers have no name for them.
const NAMA = {
  FOK: ['Krona Faroe', 'Faroese Króna'], GGP: ['Pound Guernsey', 'Guernsey Pound'], IMP: ['Pound Isle of Man', 'Isle of Man Pound'],
  JEP: ['Pound Jersey', 'Jersey Pound'], KID: ['Dolar Kiribati', 'Kiribati Dollar'], TVD: ['Dolar Tuvalu', 'Tuvaluan Dollar'],
  XCG: ['Gulden Karibia', 'Caribbean Guilder'], ZWG: ['Emas Zimbabwe', 'Zimbabwe Gold'], SLE: ['Leone Sierra Leone', 'Sierra Leonean Leone'],
};
const namaMata = new Intl.DisplayNames(bcp, { type: 'currency' });
function nama(kode) {
  const baku = namaMata.of(kode);
  return baku === kode ? (NAMA[kode] ? t(...NAMA[kode]) : '') : baku;
}
const angka = (x) => (x >= 1 || x === 0 ? format(x, lokal, 2) : new Intl.NumberFormat(bcp, { maximumSignificantDigits: 5 }).format(x));
let kurs = new Map();

function perbarui() {
  let n = null;
  try {
    n = hitung(jumlah.value, { lokal });
    if (n < 0) throw new Error();
    galat.hidden = true;
  } catch (e) {
    n = null;
    galat.hidden = false;
    galat.textContent = e.kode ? pesanGalat(e) : t('Isi angka 0 atau lebih.', 'Enter 0 or more.');
  }
  jumlah.setAttribute('aria-invalid', String(n === null));
  const [a, b] = [kurs.get(dari.value), kurs.get(ke.value)];
  if (!a || !b) return;
  const rasio = b.nilai / a.nilai;
  document.querySelector('#label-asal').textContent = t(`Jumlah (${dari.value})`, `Amount (${dari.value})`);
  document.querySelector('#label-kurs').textContent = t(`Kurs 1 ${dari.value}`, `Rate for 1 ${dari.value}`);
  document.querySelector('#label-hasil').textContent = t(`Hasil (${ke.value})`, `Result (${ke.value})`);
  isi('asal', n === null ? '–' : angka(n));
  isi('kurs', angka(rasio));
  isi('hasil', n === null ? '–' : angka(n * rasio));
  document.querySelector('#balik').textContent = `1 ${ke.value} = ${angka(1 / rasio)} ${dari.value}`;
  document.querySelector('#harian').hidden = a.langsung && b.langsung;
}

async function muat() {
  try {
    const baru = await ambilKursDunia((k) => nama(k) !== '');
    const pertama = !kurs.size;
    kurs = baru;
    if (pertama) {
      for (const [sel, awal] of [[dari, 'USD'], [ke, 'IDR']]) {
        sel.replaceChildren(...[...kurs.keys()].map((k) => new Option(nama(k) ? `${k} – ${nama(k)}` : k, k)));
        sel.value = awal;
        sel.disabled = false;
      }
    }
    const jam = new Date().toLocaleTimeString(bcp);
    status.textContent = t(`${kurs.size} mata uang. Kurs diambil pukul ${jam}, diperbarui tiap menit.`, `${kurs.size} currencies. Rates fetched at ${jam}, refreshed every minute.`);
    perbarui();
  } catch {
    status.textContent = kurs.size
      ? t('Kurs terbaru gagal diambil. Hasil memakai kurs sebelumnya.', 'Could not refresh the rates. The result uses the previous ones.')
      : t('Kurs gagal diambil. Periksa koneksi internet. Kami coba lagi dalam satu menit.', 'Could not get the rates. Check your connection. We will try again in a minute.');
  }
}

for (const el of [jumlah, dari, ke]) el.addEventListener('input', perbarui);
document.querySelector('#tukar').addEventListener('click', () => {
  [dari.value, ke.value] = [ke.value, dari.value];
  perbarui();
});
document.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
muat();
setInterval(() => { if (!document.hidden) muat(); }, 60_000);

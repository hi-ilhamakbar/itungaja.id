import { kode as bcp, lokal, pesanGalat, t } from './bahasa.js';
import { ambilKursDunia } from './kurs.js';
import { polos } from './lokasi.js';
import { format, hitung } from './mesin.js';

const MAKS = 10;
const form = document.querySelector('#kurs-dunia');
const { cari } = form.elements;
const hasil = document.querySelector('#hasil-cari');
const status = document.querySelector('#kurs-status');
const jumlahStatus = document.querySelector('#jumlah-status');
const daftar = document.querySelector('#daftar');
const pola = document.querySelector('#pola-mata');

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
const judul = (kode) => (nama(kode) ? `${kode} – ${nama(kode)}` : kode);
const angka = (x) => (x >= 1 || x === 0 ? format(x, lokal, 2) : new Intl.NumberFormat(bcp, { maximumSignificantDigits: 5 }).format(x));

let kurs = new Map();
let pilihan = ['IDR', 'USD', 'MYR', 'SGD'];
// The amount typed last. Every other row is worked out from it.
let acuan = { kode: 'IDR', nilai: 1_000_000 };

const ubah = (kode) => (acuan.nilai * kurs.get(kode).nilai) / kurs.get(acuan.kode).nilai;
const tulisJumlah = () => {
  const penuh = pilihan.length >= MAKS;
  cari.disabled = penuh || !kurs.size;
  jumlahStatus.textContent = penuh
    ? t(`Sudah ${MAKS} mata uang. Hapus satu untuk menambah yang lain.`, `You have ${MAKS} currencies. Remove one to add another.`)
    : t(`${pilihan.length} dari ${MAKS} mata uang.`, `${pilihan.length} of ${MAKS} currencies.`);
};

function segarkan() {
  [...daftar.children].forEach((baris, i) => {
    const kode = pilihan[i];
    const utama = kode === acuan.kode;
    const input = baris.querySelector('input');
    const galat = baris.querySelector('.galat');
    // Leave the field being typed in alone, so the cursor does not jump.
    if (!utama) input.value = acuan.nilai === null ? '' : angka(ubah(kode));
    input.setAttribute('aria-invalid', String(utama && acuan.nilai === null));
    galat.hidden = !(utama && acuan.nilai === null);
    galat.textContent = galat.hidden ? '' : acuan.galat;
    const rasio = kurs.get(acuan.kode).nilai / kurs.get(kode).nilai;
    baris.querySelector('.rasio').textContent = utama
      ? t('Patokan hitungan', 'Converting from this')
      : `1 ${kode} = ${angka(rasio)} ${acuan.kode}${kurs.get(kode).langsung ? '' : t(' (kurs harian)', ' (daily rate)')}`;
  });
}

function gambar() {
  daftar.replaceChildren(...pilihan.map((kode) => {
    const baris = pola.content.firstElementChild.cloneNode(true);
    const input = baris.querySelector('input');
    const hapus = baris.querySelector('button');
    baris.querySelector('h3').textContent = kode;
    baris.querySelector('.rincian').textContent = nama(kode);
    input.id = `jumlah-${kode}`;
    input.setAttribute('aria-label', t(`Jumlah dalam ${judul(kode)}`, `Amount in ${judul(kode)}`));
    if (kode === acuan.kode && acuan.nilai !== null) input.value = angka(acuan.nilai);
    input.addEventListener('focus', () => input.select());
    input.addEventListener('input', () => {
      acuan = { kode, nilai: null };
      try {
        const n = hitung(input.value, { lokal });
        if (n < 0) acuan.galat = t('Isi angka 0 atau lebih.', 'Enter 0 or more.');
        else acuan.nilai = n;
      } catch (e) {
        acuan.galat = pesanGalat(e);
      }
      segarkan();
    });
    hapus.setAttribute('aria-label', t(`Hapus ${judul(kode)}`, `Remove ${judul(kode)}`));
    hapus.disabled = pilihan.length === 1;
    hapus.addEventListener('click', () => {
      pilihan = pilihan.filter((x) => x !== kode);
      // Removing the base keeps the same value, now counted from the first row left.
      if (kode === acuan.kode) acuan = { kode: pilihan[0], nilai: acuan.nilai === null ? 1 : ubah(pilihan[0]) };
      gambar();
      cari.focus();
    });
    return baris;
  }));
  tulisJumlah();
  segarkan();
}

function tutup() {
  cari.value = '';
  hasil.replaceChildren();
  tulisJumlah();
}

function telusuri() {
  const q = polos(cari.value);
  const cocok = q.length < 2 ? [] : [...kurs.keys()]
    .filter((k) => !pilihan.includes(k) && polos(judul(k)).includes(q))
    .sort((a, b) => polos(b).startsWith(q) - polos(a).startsWith(q));
  hasil.replaceChildren(...cocok.map((k) => {
    const tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.append(Object.assign(document.createElement('strong'), { textContent: k }), ` ${nama(k)}`);
    tombol.addEventListener('click', () => {
      pilihan.push(k);
      tutup();
      gambar();
      cari.focus();
    });
    const li = document.createElement('li');
    li.append(tombol);
    return li;
  }));
  tulisJumlah();
  if (q.length < 2 || cocok.length) return;
  const ada = pilihan.find((k) => polos(judul(k)).includes(q));
  jumlahStatus.textContent = ada
    ? t(`${judul(ada)} sudah ada di daftar.`, `${judul(ada)} is already on the list.`)
    : t('Mata uang tidak ditemukan. Coba kodenya, misalnya JPY.', 'No currency found. Try its code, such as JPY.');
}

async function muat() {
  try {
    const baru = await ambilKursDunia((k) => nama(k) !== '');
    const pertama = !kurs.size;
    // A source that is down can leave currencies out, so keep the last known rate for those.
    kurs = new Map([...kurs, ...baru]);
    const jam = new Date().toLocaleTimeString(bcp);
    status.textContent = t(`Kurs diambil pukul ${jam}, diperbarui tiap menit.`, `Rates fetched at ${jam}, refreshed every minute.`);
    if (pertama) gambar(); else segarkan();
  } catch {
    status.textContent = kurs.size
      ? t('Kurs terbaru gagal diambil. Hasil memakai kurs sebelumnya.', 'Could not refresh the rates. The results use the previous ones.')
      : t('Kurs gagal diambil. Periksa koneksi internet. Kami coba lagi dalam satu menit.', 'Could not get the rates. Check your connection. We will try again in a minute.');
  }
}

cari.addEventListener('input', telusuri);
form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') tutup();
  // Browsers do not submit a form with several fields and no submit button, so handle Enter here.
  if (e.key === 'Enter' && e.target === cari) {
    e.preventDefault();
    hasil.querySelector('button')?.click();
  }
});
muat();
setInterval(() => { if (!document.hidden) muat(); }, 60_000);

import { kode as bcp, lokal, pesanGalat, t } from './bahasa.js';
import { ambilKursDunia } from './kurs.js';
import { polos } from './lokasi.js';
import { format, hitung } from './mesin.js';

const MAKS = 10;
const $ = (s) => document.querySelector(s);
const utama = $('#utama');
const daftar = $('#daftar');
const pola = $('#pola-mata');
const status = $('#kurs-status');
const tombolTambah = $('#tambah');
const dialog = $('#pilih-mata');
const cari = $('#cari');
const hasil = $('#hasil-cari');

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
const angka = (x) => (x >= 1 || x === 0 ? format(x, lokal, 2) : new Intl.NumberFormat(bcp, { maximumSignificantDigits: 4 }).format(x));

// Codes start with the country's own code, apart from the shared X currencies.
const BENDERA = { XCG: 'cw', XPF: 'pf' };
function bendera(kode, loading) {
  const img = new Image(40, 40);
  img.alt = '';
  img.loading = loading;
  img.addEventListener('error', () => { img.src = '/flags/xx.svg'; }, { once: true });
  img.src = `/flags/${BENDERA[kode] ?? (kode.startsWith('X') ? 'xx' : kode.slice(0, 2).toLowerCase())}.svg`;
  return img;
}

let kurs = new Map();
// The first currency is the one being converted. Its amount decides every other row.
let pilihan = ['IDR', 'USD', 'MYR', 'SGD'];
let nilai = 1_000_000;
let galat = '';
// The field being typed in. It is left alone, so the cursor does not jump.
let aktif = null;
let mengganti = -1;

const rasio = (kode) => kurs.get(kode).nilai / kurs.get(pilihan[0]).nilai;
const kartu = () => [utama.firstElementChild, ...daftar.querySelectorAll('.kartu')];

function segarkan() {
  kartu().forEach((k, i) => {
    const kode = pilihan[i];
    const input = k.querySelector('input');
    const pesan = k.querySelector('.galat');
    const salah = input === aktif && galat !== '';
    if (input !== aktif) input.value = nilai === null ? '' : angka(nilai * rasio(kode));
    input.setAttribute('aria-invalid', String(salah));
    pesan.hidden = !salah;
    pesan.textContent = salah ? galat : '';
    if (i) k.querySelector('.rasio').textContent = `1 ${pilihan[0]} → ${angka(rasio(kode))} ${kode}${kurs.get(kode).langsung && kurs.get(pilihan[0]).langsung ? '' : t(' (kurs harian)', ' (daily rate)')}`;
  });
}

function buatKartu(kode, i) {
  const k = pola.content.firstElementChild.cloneNode(true);
  const [ganti, hapus] = k.querySelectorAll('button');
  const input = k.querySelector('input');
  ganti.prepend(bendera(kode, 'eager'));
  ganti.querySelector('span').textContent = kode;
  ganti.setAttribute('aria-label', t(`${judul(kode)}. Ganti mata uang`, `${judul(kode)}. Change currency`));
  ganti.addEventListener('click', () => bukaPilihan(i));
  input.id = `jumlah-${kode}`;
  input.setAttribute('aria-label', t(`Jumlah dalam ${judul(kode)}`, `Amount in ${judul(kode)}`));
  input.addEventListener('focus', () => input.select());
  input.addEventListener('blur', () => {
    if (aktif !== input || galat) return;
    aktif = null;
    segarkan();
  });
  input.addEventListener('input', () => {
    aktif = input;
    galat = '';
    nilai = null;
    try {
      // An empty field is not a mistake, it only empties the other rows.
      if (input.value.trim()) {
        const n = hitung(input.value, { lokal });
        if (n < 0) galat = t('Isi angka 0 atau lebih.', 'Enter 0 or more.');
        else nilai = n / rasio(kode);
      }
    } catch (e) {
      galat = pesanGalat(e);
    }
    segarkan();
  });
  hapus.setAttribute('aria-label', i ? t(`Hapus ${judul(kode)}`, `Remove ${judul(kode)}`) : t('Kosongkan jumlah', 'Clear the amount'));
  hapus.addEventListener('click', () => {
    if (i) {
      pilihan.splice(i, 1);
      gambar();
      tombolTambah.focus();
    } else {
      input.value = '';
      input.dispatchEvent(new Event('input'));
      input.focus();
    }
  });
  return k;
}

function gambar() {
  aktif = null;
  galat = '';
  const [pertama, ...lain] = pilihan.map(buatKartu);
  utama.replaceChildren(pertama);
  daftar.replaceChildren(...lain.map((k) => {
    const li = document.createElement('li');
    li.append(k);
    return li;
  }));
  const penuh = pilihan.length >= MAKS;
  tombolTambah.disabled = penuh;
  $('#jumlah-status').textContent = penuh
    ? t(`Sudah ${MAKS} mata uang. Hapus satu untuk menambah yang lain.`, `You have ${MAKS} currencies. Remove one to add another.`)
    : t(`${pilihan.length} dari ${MAKS} mata uang.`, `${pilihan.length} of ${MAKS} currencies.`);
  segarkan();
}

function pilih(kode) {
  const ada = pilihan.indexOf(kode);
  if (mengganti < 0) pilihan.push(kode);
  else {
    // Picking a currency that is already shown swaps the two rows.
    if (ada >= 0) pilihan[ada] = pilihan[mengganti];
    pilihan[mengganti] = kode;
  }
  const i = mengganti < 0 ? pilihan.length - 1 : mengganti;
  dialog.close();
  gambar();
  kartu()[i].querySelector('button').focus();
}

function telusuri() {
  const q = polos(cari.value);
  const cocok = [...kurs.keys()]
    .filter((k) => polos(judul(k)).includes(q) && (mengganti < 0 ? !pilihan.includes(k) : k !== pilihan[mengganti]))
    .sort((a, b) => polos(b).startsWith(q) - polos(a).startsWith(q));
  hasil.replaceChildren(...cocok.map((k) => {
    const tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.append(bendera(k, 'lazy'), Object.assign(document.createElement('strong'), { textContent: k }), ` ${nama(k)}`);
    tombol.addEventListener('click', () => pilih(k));
    const li = document.createElement('li');
    li.append(tombol);
    return li;
  }));
  hasil.scrollTop = 0;
  $('#cari-kosong').textContent = cocok.length ? '' : t('Tidak ditemukan, atau sudah ada di daftar. Coba kodenya, misalnya JPY.', 'Not found, or already on the list. Try its code, such as JPY.');
}

function bukaPilihan(i) {
  mengganti = i;
  cari.value = '';
  telusuri();
  dialog.showModal();
}

async function muat() {
  try {
    const baru = await ambilKursDunia((k) => nama(k) !== '');
    const pertama = !kurs.size;
    // A source that is down can leave currencies out, so keep the last known rate for those.
    kurs = new Map([...kurs, ...baru]);
    const jam = new Date().toLocaleTimeString(bcp);
    status.textContent = t(`Kurs tengah pasar pukul ${jam}, diperbarui tiap menit.`, `Mid-market rates at ${jam}, refreshed every minute.`);
    if (pertama) gambar(); else segarkan();
  } catch {
    status.textContent = kurs.size
      ? t('Kurs terbaru gagal diambil. Hasil memakai kurs sebelumnya.', 'Could not refresh the rates. The results use the previous ones.')
      : t('Kurs gagal diambil. Periksa koneksi internet. Kami coba lagi dalam satu menit.', 'Could not get the rates. Check your connection. We will try again in a minute.');
  }
}

tombolTambah.addEventListener('click', () => bukaPilihan(-1));
cari.addEventListener('input', telusuri);
cari.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  if (cari.value.trim()) hasil.querySelector('button')?.click();
});
$('#tutup').addEventListener('click', () => dialog.close());
// A click on the backdrop lands on the dialog itself.
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
muat();
setInterval(() => { if (!document.hidden) muat(); }, 60_000);

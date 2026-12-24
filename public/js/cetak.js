import { kode as bcp, lokal, pesanGalat, t } from './bahasa.js';
import { hitung } from './mesin.js';
import { muat, simpan } from './simpan.js';
import { catat, jumlahkan } from './struk.js';

const $ = (s) => document.querySelector(s);
const form = $('#entri');
const { toko, nama, hitungan } = form.elements;
const galat = $('#hitungan-galat');
const kertas = $('#struk');
const uang = (x) => new Intl.NumberFormat(bcp, { maximumFractionDigits: 2 }).format(x).replace('-', '−');
const KUNCI = 'itungaja-struk';
let data = muat(KUNCI, { toko: '', baris: [] });

function gambar() {
  const { baris, total } = jumlahkan(data.baris);
  $('#struk-toko').textContent = data.toko || 'itungaja.id';
  $('#struk-waktu').textContent = (data.waktu ? new Date(data.waktu) : new Date()).toLocaleString(bcp, { dateStyle: 'medium', timeStyle: 'medium' });
  $('#struk-baris').replaceChildren(...baris.map((b) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = b.nama || t('Tanpa keterangan', 'No description');
    // Show the working only when it says more than the amount itself.
    if (b.rumus !== uang(b.nilai)) th.append(Object.assign(document.createElement('small'), { textContent: b.rumus }));
    const td = document.createElement('td');
    td.textContent = `${uang(b.nilai)} ${b.op}`;
    tr.append(th, td);
    return tr;
  }));
  $('#struk-jumlah').textContent = String(baris.length);
  $('#struk-total').textContent = uang(total);
  for (const id of ['#cetak', '#batal', '#baru']) $(id).disabled = !baris.length;
  $('#gagal-simpan').hidden = simpan(KUNCI, data);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    const entri = catat(hitungan.value, e.submitter?.value === '-' ? '−' : '+', nama.value.trim(), (s) => hitung(s, { lokal }));
    data.baris.push(entri);
    data.waktu = Date.now();
    galat.hidden = true;
    hitungan.setAttribute('aria-invalid', 'false');
    nama.value = '';
    hitungan.value = '';
    nama.focus();
    gambar();
  } catch (x) {
    galat.hidden = false;
    galat.textContent = pesanGalat(x);
    hitungan.setAttribute('aria-invalid', 'true');
    hitungan.focus();
  }
});
toko.value = data.toko;
toko.addEventListener('input', () => { data.toko = toko.value.trim(); gambar(); });
$('#batal').addEventListener('click', () => { data.baris.pop(); gambar(); });
$('#baru').addEventListener('click', () => {
  if (!confirm(t('Hapus struk ini dan mulai yang baru?', 'Clear this receipt and start a new one?'))) return;
  data = { toko: data.toko, baris: [] };
  gambar();
});
$('#cetak').addEventListener('click', () => print());
document.querySelectorAll('[name="lebar"]').forEach((r) => r.addEventListener('change', () => kertas.classList.toggle('lebar', r.value === '80')));
gambar();

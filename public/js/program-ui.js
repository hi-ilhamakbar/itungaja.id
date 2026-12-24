import { lokal, pesanGalat, t } from './bahasa.js';
import { format, hitung } from './mesin.js';
import { jalankan, susun } from './program.js';
import { muat, simpan } from './simpan.js';

const $ = (s) => document.querySelector(s);
const kode = $('#kode');
const nama = $('#nama');
const masukan = $('#masukan');
const keluaran = $('#keluaran');
const status = $('#status');
const tersimpan = $('#tersimpan');
const KUNCI = 'itungaja-program';
let program = muat(KUNCI, {});

const CONTOH = {
  diskon: t(`REM Diskon bertingkat
INPUT harga "Harga awal"
INPUT d1 "Diskon pertama (%)"
INPUT d2 "Diskon kedua (%)"
bayar = harga * (1 - d1/100) * (1 - d2/100)
PRINT "Bayar", bayar
PRINT "Hemat", harga - bayar`, `REM Stacked discounts
INPUT price "Original price"
INPUT d1 "First discount (%)"
INPUT d2 "Second discount (%)"
pay = price * (1 - d1/100) * (1 - d2/100)
PRINT "You pay", pay
PRINT "You save", price - pay`),
  tabungan: t(`REM Tabungan per tahun
INPUT setor "Setoran per bulan"
INPUT bunga "Bunga per tahun (%)"
INPUT lama "Lama (tahun)"
saldo = 0
FOR th = 1 TO lama
  FOR bln = 1 TO 12
    saldo = saldo * (1 + bunga/1200) + setor
  NEXT
  PRINT "Tahun", th, ":", round(saldo)
NEXT`, `REM Savings by year
INPUT deposit "Monthly deposit"
INPUT rate "Yearly interest (%)"
INPUT years "Years"
balance = 0
FOR y = 1 TO years
  FOR m = 1 TO 12
    balance = balance * (1 + rate/1200) + deposit
  NEXT
  PRINT "Year", y, ":", round(balance)
NEXT`),
  prima: t(`REM Bilangan prima sampai n
INPUT n "Sampai angka"
FOR i = 2 TO n
  prima = 1
  k = 2
  WHILE k * k <= i AND prima
    IF i MOD k = 0 THEN prima = 0
    k = k + 1
  WEND
  IF prima THEN PRINT i
NEXT`, `REM Prime numbers up to n
INPUT n "Up to"
FOR i = 2 TO n
  prime = 1
  k = 2
  WHILE k * k <= i AND prime
    IF i MOD k = 0 THEN prime = 0
    k = k + 1
  WEND
  IF prime THEN PRINT i
NEXT`),
};
const NILAI_CONTOH = { diskon: [200000, 50, 20], tabungan: [500000, 6, 5], prima: [50] };

const PESAN = {
  perintah: t('perintah ini tidak dikenal.', 'unknown command.'),
  blok: t('penutup blok ini tidak punya pasangan.', 'this closes a block that was never opened.'),
  belumTutup: t('ada blok yang belum ditutup: ', 'a block is still open: '),
  lama: t('program dihentikan karena terlalu panjang. Periksa apakah perulangannya bisa berakhir.', 'stopped because it ran too long. Check that the loop can end.'),
  langkahNol: t('STEP tidak boleh 0.', 'STEP cannot be 0.'),
};
const jelaskan = (e) => t(`Baris ${e.baris}: `, `Line ${e.baris}: `) + (PESAN[e.kode] ? PESAN[e.kode] + (e.kode === 'belumTutup' ? e.rinci : '') : pesanGalat(e));

function galat(teks) {
  keluaran.classList.add('galat');
  keluaran.textContent = teks;
}

// Rebuilds the INPUT fields and keeps numbers already typed under the same name.
function isian(nilai = []) {
  let daftar;
  try { daftar = susun(kode.value).masukan; } catch { return; }
  const lama = new Map([...masukan.querySelectorAll('input')].map((i) => [i.name, i.value]));
  masukan.replaceChildren(...daftar.map((m, i) => {
    const div = Object.assign(document.createElement('div'), { className: 'isian' });
    const label = Object.assign(document.createElement('label'), { htmlFor: `isi-${m.nama}`, textContent: m.label });
    const input = Object.assign(document.createElement('input'), { type: 'text', inputMode: 'decimal', id: `isi-${m.nama}`, name: m.nama, value: nilai[i] === undefined ? lama.get(m.nama) ?? '' : format(nilai[i], lokal) });
    div.append(label, input);
    return div;
  }));
}

function daftarProgram() {
  tersimpan.replaceChildren(new Option(t('Pilih program', 'Choose a program'), ''), ...Object.keys(program).sort().map((n) => new Option(n, n)));
  $('#hapus').disabled = true;
}

$('#form-program').addEventListener('submit', (e) => {
  e.preventDefault();
  keluaran.classList.remove('galat');
  try {
    const p = susun(kode.value);
    const nilai = p.masukan.map((m) => {
      const input = document.getElementById(`isi-${m.nama}`);
      try { return [m.nama, hitung(input.value, { lokal })]; } catch {
        input.focus();
        throw Object.assign(new Error(), { teks: t(`Isi dulu "${m.label}" dengan angka.`, `Enter a number for "${m.label}" first.`) });
      }
    });
    keluaran.textContent = jalankan(p, nilai, (x) => format(x, lokal)).join('\n') || t('Selesai. Program ini tidak punya PRINT.', 'Done. This program has no PRINT.');
  } catch (x) {
    galat(x.teks ?? jelaskan(x));
  }
});
kode.addEventListener('input', () => isian());
$('#contoh').addEventListener('change', (e) => {
  const pilih = e.target.value;
  if (!pilih) return;
  if (kode.value.trim() && !Object.values({ ...CONTOH, ...program }).includes(kode.value) && !confirm(t('Ganti program yang belum disimpan?', 'Replace the unsaved program?'))) { e.target.value = ''; return; }
  kode.value = CONTOH[pilih];
  nama.value = e.target.selectedOptions[0].textContent;
  isian(NILAI_CONTOH[pilih]);
  keluaran.textContent = '';
});
$('#simpan').addEventListener('click', () => {
  const n = nama.value.trim();
  if (!n) { status.textContent = t('Beri nama dulu supaya bisa disimpan.', 'Give it a name first.'); nama.focus(); return; }
  if (Object.hasOwn(program, n) && program[n] !== kode.value && !confirm(t(`Timpa program "${n}"?`, `Overwrite the program "${n}"?`))) return;
  const baru = { ...program, [n]: kode.value };
  if (!simpan(KUNCI, baru)) { status.textContent = t('Gagal menyimpan. Penyimpanan browser penuh atau diblokir.', 'Could not save. Browser storage is full or blocked.'); return; }
  program = baru;
  daftarProgram();
  tersimpan.value = n;
  $('#hapus').disabled = false;
  status.textContent = t(`"${n}" tersimpan di browser ini.`, `"${n}" is saved in this browser.`);
});
tersimpan.addEventListener('change', () => {
  const n = tersimpan.value;
  $('#hapus').disabled = !n;
  if (!n) return;
  kode.value = program[n];
  nama.value = n;
  isian();
  keluaran.textContent = '';
});
$('#hapus').addEventListener('click', () => {
  const n = tersimpan.value;
  if (!confirm(t(`Hapus program "${n}"?`, `Delete the program "${n}"?`))) return;
  delete program[n];
  simpan(KUNCI, program);
  daftarProgram();
  status.textContent = t(`"${n}" dihapus.`, `"${n}" deleted.`);
});
daftarProgram();
kode.value = CONTOH.diskon;
isian(NILAI_CONTOH.diskon);

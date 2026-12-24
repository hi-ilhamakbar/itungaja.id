import { lokal, pesanGalat, t } from './bahasa.js';
import { bersihkan, selesaikan } from './selesaikan.js';

const $ = (s) => document.querySelector(s);
const soal = $('#soal');
const status = $('#status');
const jawaban = $('#jawaban');
const kanvas = $('#pratinjau');
const DASAR = '/vendor/tesseract';
let pembaca;

function elemen(nama, teks, kelas = '') {
  return Object.assign(document.createElement(nama), { textContent: teks, className: kelas });
}

function kerjakan() {
  const baris = soal.value.split('\n').map((b) => b.trim()).filter(Boolean).slice(0, 20);
  jawaban.replaceChildren(...baris.map((b, i) => {
    const div = elemen('article', '', 'nota');
    div.append(elemen('h3', t(`Soal ${i + 1}: `, `Problem ${i + 1}: `) + b));
    try {
      const h = selesaikan(b, lokal, t);
      const ol = elemen('ol', '');
      ol.append(...h.langkah.map((l) => {
        const li = elemen('li', l.judul);
        if (l.isi) li.append(elemen('p', l.isi, 'baris-hitung'));
        return li;
      }));
      div.append(ol, elemen('p', t('Jawaban: ', 'Answer: ') + h.jawaban, 'jawaban'));
    } catch (e) {
      div.append(elemen('p', e.kode === 'jenis' ? t('Jenis soal ini belum bisa dikerjakan. Yang bisa: hitungan angka, serta persamaan linear dan kuadrat dengan satu huruf.', 'This kind of problem is not supported yet. It handles sums, and linear or quadratic equations with one unknown.') : `${pesanGalat(e)} ${t('Betulkan tulisannya di kotak soal.', 'Correct it in the text box.')}`, 'galat'));
    }
    return div;
  }));
}

async function siapkan() {
  const { createWorker } = await import(`${DASAR}/tesseract.esm.min.js`).then((m) => m.default);
  const w = await createWorker('eng', 1, {
    workerPath: `${DASAR}/worker.min.js`, corePath: `${DASAR}/tesseract-core-simd-lstm.wasm.js`, langPath: DASAR, workerBlobURL: false,
    logger: (m) => { if (m.status === 'recognizing text') status.textContent = t(`Membaca foto… ${Math.round(m.progress * 100)}%`, `Reading the photo… ${Math.round(m.progress * 100)}%`); },
  });
  await w.setParameters({ tessedit_pageseg_mode: '6', tessedit_char_blacklist: '|_~«»' });
  return w;
}

async function baca(berkas) {
  jawaban.replaceChildren();
  status.textContent = t('Menyiapkan pembaca soal. Yang pertama kali agak lama karena mengunduh sekitar 5 MB.', 'Getting the reader ready. The first time takes longer, as it downloads about 5 MB.');
  try {
    const gambar = await createImageBitmap(berkas);
    const skala = Math.min(3, 1600 / Math.max(gambar.width, gambar.height));
    kanvas.width = gambar.width * skala;
    kanvas.height = gambar.height * skala;
    kanvas.getContext('2d').drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    kanvas.hidden = false;
  } catch {
    status.textContent = t('Berkas ini bukan foto yang bisa dibuka. Pakai JPG atau PNG.', 'This file is not a photo we can open. Use JPG or PNG.');
    return;
  }
  try {
    pembaca ??= siapkan();
    const { data } = await (await pembaca).recognize(kanvas);
    const teks = bersihkan(data.text);
    if (!teks) {
      status.textContent = t('Tidak ada soal yang terbaca. Foto lebih dekat, tegak lurus, dan terang, atau ketik soalnya.', 'No problem was found. Take the photo closer, straight on and in good light, or type it.');
      return;
    }
    // Misread digits would give a confident wrong answer, so the visitor checks the text before solving.
    soal.value = teks;
    status.textContent = t('Selesai dibaca. Cocokkan dulu tulisannya dengan soal aslinya, terutama angka dan pangkat kecil seperti x². Kalau sudah sama, tekan Kerjakan.', 'Done. Compare the text with the original first, especially digits and small powers such as x². When it matches, press Solve.');
  } catch {
    pembaca = undefined;
    status.textContent = t('Pembaca foto gagal dimuat. Periksa koneksi internet lalu coba lagi, atau ketik soalnya.', 'The photo reader could not load. Check your connection and try again, or type the problem.');
  }
}

for (const id of ['#kamera', '#galeri']) {
  $(id).addEventListener('change', (e) => {
    const [berkas] = e.target.files;
    e.target.value = '';
    if (berkas) baca(berkas);
  });
}
$('#form-soal').addEventListener('submit', (e) => { e.preventDefault(); kerjakan(); });
kerjakan();

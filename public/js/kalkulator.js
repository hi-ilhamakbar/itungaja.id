import { lokal, pesanGalat, t } from './bahasa.js';
import { format, hitung } from './mesin.js';

const layar = document.querySelector('#layar');
const hasil = document.querySelector('#hasil');
const riwayat = document.querySelector('#riwayat');
const tanda = document.querySelector('#memori');
const nilai = new Map([['ans', 0]]);
let memori = 0;
let selesai = false;

const sudut = () => document.querySelector('[name="sudut"]:checked')?.value ?? 'deg';
const coba = () => hitung(layar.value, { lokal, sudut: sudut(), nilai });

// Shows the answer while typing. Unfinished input stays quiet until "=" is pressed.
function pratinjau() {
  hasil.classList.remove('galat');
  try { hasil.textContent = layar.value.trim() ? format(coba(), lokal) : '0'; } catch { hasil.textContent = ' '; }
}

function sisip(teks) {
  // After "=", an operator continues from the answer and anything else starts afresh.
  if (selesai) layar.value = /^[-+×÷−^!%²PC]|^ mod/.test(teks) ? layar.value : '';
  const [a, b] = selesai ? [layar.value.length, layar.value.length] : [layar.selectionStart, layar.selectionEnd];
  selesai = false;
  layar.setRangeText(teks, a, b, 'end');
  layar.scrollLeft = layar.scrollWidth;
  pratinjau();
}

function samaDengan() {
  if (!layar.value.trim()) return;
  try {
    const h = coba();
    const teks = format(h, lokal);
    nilai.set('ans', h);
    const li = document.createElement('li');
    const tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.dataset.k = teks;
    tombol.append(`${layar.value} = `, Object.assign(document.createElement('strong'), { textContent: teks }));
    li.append(tombol);
    riwayat.prepend(li);
    if (riwayat.children.length > 20) riwayat.lastChild.remove();
    riwayat.parentElement.hidden = false;
    layar.value = teks;
    hasil.textContent = teks;
    selesai = true;
  } catch (e) {
    hasil.classList.add('galat');
    hasil.textContent = pesanGalat(e);
  }
}

const AKSI = {
  sama: samaDengan,
  bersih() { layar.value = ''; selesai = false; pratinjau(); },
  hapus() {
    selesai = false;
    let [a, b] = [layar.selectionStart, layar.selectionEnd];
    // A function name such as "sin(" goes in one press.
    if (a === b) a -= /(?:[a-z]+\(| mod |.)$/.exec(layar.value.slice(0, a))?.[0].length ?? 0;
    layar.setRangeText('', a, b, 'end');
    pratinjau();
  },
  mc() { memori = 0; },
  mr() { sisip(format(memori, lokal)); },
  mtambah() { try { memori += coba(); } catch (e) { hasil.textContent = pesanGalat(e); } },
  mkurang() { try { memori -= coba(); } catch (e) { hasil.textContent = pesanGalat(e); } },
};

document.querySelector('.kalku').addEventListener('click', (e) => {
  const tombol = e.target.closest('button');
  if (!tombol) return;
  if (tombol.dataset.k) sisip(tombol.dataset.k);
  else AKSI[tombol.dataset.a]?.();
  if (tanda) tanda.textContent = memori ? `M = ${format(memori, lokal)}` : t('Memori kosong', 'Memory empty');
});
document.querySelectorAll('[name="sudut"]').forEach((r) => r.addEventListener('change', pratinjau));
layar.addEventListener('input', () => { selesai = false; pratinjau(); });
layar.addEventListener('keydown', (e) => {
  const operator = { '*': '×', '/': '÷' }[e.key];
  if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); samaDengan(); }
  else if (e.key === 'Escape') AKSI.bersih();
  else if (operator) { e.preventDefault(); sisip(operator); }
  else if (selesai && /^[\d.,(a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) { layar.value = ''; selesai = false; }
});
pratinjau();

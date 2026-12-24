import { kode as bcp, lokal, pesanGalat, t } from './bahasa.js';
import { arusKas, bunga, cicilan, investasi, model } from './keuangan.js';
import { format, hitung } from './mesin.js';

const uang = (x) => format(x, lokal, Math.abs(x) >= 1000 ? 0 : 2);
const persen = (x) => (x === null ? t('tidak ada', 'none') : `${format(x, lokal, 2)}%`);

const HITUNG = {
  cicilan: (v) => {
    const h = cicilan(v.pokok, v.bunga, v.bulan, v.metode);
    const akhir = v.metode === 'menurun' ? uang(h.terakhir) : t('sama', 'same');
    return [{ pokok: uang(v.pokok), totalBunga: uang(h.totalBunga), total: uang(h.total), pertama: uang(h.pertama), terakhir: akhir }, h.baris.map((b) => [b.ke, uang(b.angsuran), uang(b.pokok), uang(b.bunga), uang(b.sisa)])];
  },
  bunga: (v) => {
    const h = bunga(v.pokok, v.bunga, v.tahun, v.jenis === 'tunggal' ? 'tunggal' : 'majemuk', Number(v.jenis) || 1);
    return [{ pokok: uang(v.pokok), bunga: uang(h.bunga), akhir: uang(h.akhir), efektif: persen(h.efektif) }];
  },
  investasi: (v) => {
    const h = investasi(v.awal, v.setoran, v.bunga, v.tahun);
    return [{ setor: uang(h.setor), hasil: uang(h.hasil), saldo: uang(h.saldo) }, h.baris.map((b) => [b.ke, uang(b.setor), uang(b.hasil), uang(b.saldo)])];
  },
  arus: (v) => {
    const h = arusKas(v.modal, v.masuk, v.bunga);
    return [{ kini: uang(h.npv + v.modal), modal: uang(v.modal), npv: uang(h.npv), irr: persen(h.irr), balik: h.balikModal === null ? t('belum kembali', 'not recovered') : t(`${format(h.balikModal, lokal, 1)} tahun`, `${format(h.balikModal, lokal, 1)} years`) }, h.baris.map((b) => [b.ke, uang(b.nilai), uang(b.kini), uang(b.kumulatif)])];
  },
  model: (v) => {
    const h = model(v);
    return [{ total: uang(h.total), impas: h.impas === null ? t('tidak ada', 'none') : uang(h.impas), marjin: persen(h.marjin) }, h.baris.map((b) => [b.ke, uang(b.omzet), uang(b.biaya), uang(b.bersih), uang(b.kumulatif)])];
  },
};

function baca(input) {
  const { min, maks, bulat, daftar } = input.dataset;
  const satu = (teks) => {
    const x = hitung(teks, { lokal });
    if (x < Number(min) || x > Number(maks) || (bulat !== undefined && !Number.isInteger(x))) throw new RangeError();
    return x;
  };
  const galat = input.parentElement.querySelector('.galat');
  try {
    const h = daftar === undefined ? satu(input.value) : input.value.split(';').filter((x) => x.trim()).map(satu);
    if (daftar !== undefined && (!h.length || h.length > 50)) throw new RangeError();
    galat.hidden = true;
    input.setAttribute('aria-invalid', 'false');
    return h;
  } catch (e) {
    const f = (x) => new Intl.NumberFormat(bcp).format(x);
    const jenis = bulat === undefined ? t('angka', 'a number') : t('angka bulat', 'a whole number');
    galat.textContent = e.kode ? pesanGalat(e) : t(`Isi ${jenis} dari ${f(min)} sampai ${f(maks)}.`, `Enter ${jenis} from ${f(min)} to ${f(maks)}.`);
    galat.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    return null;
  }
}

for (const form of document.querySelectorAll('form[data-hitung]')) {
  const wadah = form.closest('details');
  const perbarui = () => {
    const v = {};
    for (const el of form.elements) if (el.name) v[el.name] = el.tagName === 'SELECT' ? el.value : baca(el);
    const siap = !Object.values(v).includes(null);
    const [nilai, baris] = siap ? HITUNG[form.dataset.hitung](v) : [{}, []];
    for (const sel of wadah.querySelectorAll('[data-nilai]')) sel.textContent = nilai[sel.dataset.nilai] ?? '–';
    wadah.querySelector('tbody[data-baris]')?.replaceChildren(...(baris ?? []).map((b) => {
      const tr = document.createElement('tr');
      tr.append(...b.map((x, i) => {
        const sel = document.createElement(i ? 'td' : 'th');
        if (!i) sel.scope = 'row';
        sel.textContent = x;
        return sel;
      }));
      return tr;
    }));
  };
  form.addEventListener('input', perbarui);
  form.addEventListener('submit', (e) => e.preventDefault());
  perbarui();
}

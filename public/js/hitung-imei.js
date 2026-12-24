// Rates for passenger-carried phones under PMK 34/2025, in force since 6 June 2025.
export const PEMBEBASAN_USD = 500;
const BEA_MASUK = 10; // percent
const PPN = 11; // percent, effective: 12% x 11/12

// Levies are rounded up to the next thousand rupiah.
const persenKeRibuan = (nilai, persen) => Math.ceil((nilai * persen) / 100_000) * 1000;

export function hitungImei(hargaAsing, kurs, kursUsd, dapatPembebasan) {
  const harga = Math.round(hargaAsing * kurs);
  const pembebasan = dapatPembebasan ? Math.min(harga, Math.round(PEMBEBASAN_USD * kursUsd)) : 0;
  const nilaiPabean = harga - pembebasan;
  const beaMasuk = persenKeRibuan(nilaiPabean, BEA_MASUK);
  const ppn = persenKeRibuan(nilaiPabean + beaMasuk, PPN);
  return { harga, pembebasan, nilaiPabean, beaMasuk, ppn, total: beaMasuk + ppn };
}

// Accepts 1299, 1299,50, 1.299,50 and 1,299.50. Returns NaN for anything else.
export function bacaAngka(teks) {
  const t = teks.trim();
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) return Number(t.replaceAll('.', '').replace(',', '.'));
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(t)) return Number(t.replaceAll(',', ''));
  if (/^\d+([.,]\d{1,2})?$/.test(t)) return Number(t.replace(',', '.'));
  return NaN;
}

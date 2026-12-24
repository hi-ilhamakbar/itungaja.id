// Rates are yearly percentages. Amounts are plain numbers in one currency.
export function cicilan(pokok, bungaTahunan, bulan, metode = 'anuitas') {
  const i = bungaTahunan / 1200;
  const tetap = i === 0 ? pokok / bulan : (pokok * i) / (1 - (1 + i) ** -bulan);
  const baris = [];
  let sisa = pokok;
  for (let ke = 1; ke <= bulan; ke += 1) {
    const bunga = (metode === 'flat' ? pokok : sisa) * i;
    const pokokBulan = metode === 'anuitas' ? tetap - bunga : pokok / bulan;
    sisa = ke === bulan ? 0 : sisa - pokokBulan;
    baris.push({ ke, pokok: pokokBulan, bunga, angsuran: pokokBulan + bunga, sisa });
  }
  const totalBunga = baris.reduce((a, b) => a + b.bunga, 0);
  return { pertama: baris[0].angsuran, terakhir: baris.at(-1).angsuran, totalBunga, total: pokok + totalBunga, baris };
}

export function bunga(pokok, persen, tahun, jenis = 'majemuk', kaliSetahun = 12) {
  const akhir = jenis === 'tunggal'
    ? pokok * (1 + (persen / 100) * tahun)
    : pokok * (1 + persen / 100 / kaliSetahun) ** (kaliSetahun * tahun);
  return { akhir, bunga: akhir - pokok, efektif: jenis === 'tunggal' ? persen : ((1 + persen / 100 / kaliSetahun) ** kaliSetahun - 1) * 100 };
}

// Deposits are made at the end of each month and compound monthly.
export function investasi(awal, setoran, persen, tahun) {
  const i = persen / 1200;
  const baris = [];
  let saldo = awal;
  for (let th = 1; th <= tahun; th += 1) {
    for (let b = 0; b < 12; b += 1) saldo = saldo * (1 + i) + setoran;
    const setor = awal + setoran * 12 * th;
    baris.push({ ke: th, setor, hasil: saldo - setor, saldo });
  }
  return { ...baris.at(-1), baris };
}

export const npv = (arus, persen) => arus.reduce((a, x, t) => a + x / (1 + persen / 100) ** t, 0);

export function irr(arus) {
  const f = (r) => npv(arus, r * 100);
  // Scan for a sign change first, because the curve is not always monotonic.
  let a = -0.99;
  for (let b = -0.98; b <= 100; b = b < 1 ? b + 0.01 : b * 1.1) {
    if (f(a) * f(b) <= 0) {
      let [kiri, kanan] = [a, b];
      for (let k = 0; k < 100; k += 1) {
        const t = (kiri + kanan) / 2;
        if (f(kiri) * f(t) <= 0) kanan = t; else kiri = t;
      }
      return ((kiri + kanan) / 2) * 100;
    }
    a = b;
  }
  return null;
}

export function arusKas(modal, masuk, persen) {
  const arus = [-modal, ...masuk];
  let kumulatif = 0;
  let balikModal = null;
  const baris = arus.map((nilai, t) => {
    const sebelum = kumulatif;
    kumulatif += nilai;
    if (balikModal === null && sebelum < 0 && kumulatif >= 0) balikModal = t - 1 - sebelum / nilai;
    return { ke: t, nilai, kini: nilai / (1 + persen / 100) ** t, kumulatif };
  });
  return { npv: npv(arus, persen), irr: irr(arus), balikModal, baris };
}

export function model({ pendapatan, tumbuh, variabel, tetap, naikTetap, pajak, tahun }) {
  const baris = [];
  let kumulatif = 0;
  for (let ke = 1; ke <= tahun; ke += 1) {
    const omzet = pendapatan * (1 + tumbuh / 100) ** (ke - 1);
    const biaya = omzet * (variabel / 100) + tetap * (1 + naikTetap / 100) ** (ke - 1);
    const kotor = omzet - biaya;
    const bersih = kotor - Math.max(0, kotor) * (pajak / 100);
    kumulatif += bersih;
    baris.push({ ke, omzet, biaya, bersih, kumulatif });
  }
  return { impas: variabel < 100 ? tetap / (1 - variabel / 100) : null, total: kumulatif, marjin: (baris.at(-1).bersih / baris.at(-1).omzet) * 100, baris };
}

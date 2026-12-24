// Both endpoints are free, need no key and quote every currency against USD.
const SUMBER = [
  { nama: 'Coinbase', situs: 'https://www.coinbase.com/', url: 'https://api.coinbase.com/v2/exchange-rates?currency=USD', rates: (d) => d.data.rates },
  { nama: 'ExchangeRate-API', harian: true, situs: 'https://www.exchangerate-api.com', url: 'https://open.er-api.com/v6/latest/USD', rates: (d) => d.rates },
];

export const KURS_MIN = 10;
export const KURS_MAKS = 100_000;

// Turns "units per USD" into whole rupiah per unit, rounded up. Throws when a rate is missing or implausible.
export function keRupiah(rates, kode) {
  return Object.fromEntries(kode.map((k) => {
    const kurs = Math.ceil(Number(rates.IDR) / Number(rates[k]));
    if (!(kurs >= KURS_MIN && kurs <= KURS_MAKS)) throw new Error(`Bad rate for ${k}`);
    return [k, kurs];
  }));
}

async function ambilSumber({ url, rates }) {
  const res = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return rates(await res.json());
}

export async function ambilKurs(kode) {
  let galat;
  for (const sumber of SUMBER) {
    try {
      const { nama, situs, harian } = sumber;
      return { nama, situs, harian, kurs: keRupiah(await ambilSumber(sumber), kode) };
    } catch (e) {
      galat = e;
    }
  }
  throw galat;
}

// Replaced currencies that the sources still quote.
const USANG = new Set(['ANG', 'BGN', 'HRK', 'SLL', 'ZWL']);

/**
 * Merges live and daily "units per USD" into Map(code => { nilai, langsung }).
 * A live rate more than 5% off the daily one is not trusted: some thinly traded currencies are quoted wrongly.
 */
export function gabungKurs(langsung, harian, dikenal) {
  const hasil = new Map();
  for (const kode of Object.keys(harian ?? langsung).filter((k) => !USANG.has(k) && (harian || dikenal(k))).sort()) {
    const [l, h] = [Number(langsung?.[kode]), Number(harian?.[kode])];
    const pakai = l > 0 && (!harian || Math.abs(l / h - 1) <= 0.05);
    const nilai = pakai ? l : h;
    if (nilai > 0 && Number.isFinite(nilai)) hasil.set(kode, { nilai, langsung: pakai });
  }
  return hasil;
}

export async function ambilKursDunia(dikenal) {
  const [langsung, harian] = (await Promise.allSettled(SUMBER.map(ambilSumber))).map((r) => r.value);
  if (!langsung && !harian) throw new Error('No rates');
  return gabungKurs(langsung, harian, dikenal);
}

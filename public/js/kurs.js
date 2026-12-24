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

export async function ambilKurs(kode) {
  let galat;
  for (const { nama, situs, harian, url, rates } of SUMBER) {
    try {
      const res = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { nama, situs, harian, kurs: keRupiah(rates(await res.json()), kode) };
    } catch (e) {
      galat = e;
    }
  }
  throw galat;
}

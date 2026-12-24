const cache = new Map();

// Wall-clock fields shown in a zone at a given instant.
export function bagian(instan, zona) {
  if (!cache.has(zona)) {
    cache.set(zona, new Intl.DateTimeFormat('en-US', {
      timeZone: zona, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
    }));
  }
  const p = Object.fromEntries(cache.get(zona).formatToParts(instan).map(({ type, value }) => [type, Number(value)]));
  return { tahun: p.year, bulan: p.month, tanggal: p.day, jam: p.hour, menit: p.minute };
}

const sebagaiUtc = (b) => Date.UTC(b.tahun, b.bulan - 1, b.tanggal, b.jam, b.menit);

export function selisihMenit(instan, zona) {
  return (sebagaiUtc(bagian(instan, zona)) - Math.floor(instan / 60_000) * 60_000) / 60_000;
}

export function labelUtc(menit) {
  const m = Math.abs(menit);
  return `UTC${menit < 0 ? '−' : '+'}${Math.floor(m / 60)}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''}`;
}

// Instant at which the zone's clock shows these fields.
export function keInstan(b, zona) {
  const utc = sebagaiUtc(b);
  const tebakan = utc - selisihMenit(utc, zona) * 60_000;
  // Second pass corrects guesses that landed on the other side of a DST change.
  return utc - selisihMenit(tebakan, zona) * 60_000;
}

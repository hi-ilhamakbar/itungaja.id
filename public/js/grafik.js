// Numeric analysis of f on [a, b]. f returns NaN where it is undefined.
const LANGKAH = 2000;

export const turunan = (f, x) => {
  const h = 1e-5 * Math.max(1, Math.abs(x));
  return (f(x + h) - f(x - h)) / (2 * h);
};

function belah(g, a, b) {
  let [x, y] = [a, b];
  let gx = g(x);
  for (let i = 0; i < 80; i += 1) {
    const m = (x + y) / 2;
    const gm = g(m);
    if (gx * gm <= 0) y = m; else { x = m; gx = gm; }
  }
  return (x + y) / 2;
}

const rapi = (x) => (Math.abs(x) < 1e-9 ? 0 : Number(x.toPrecision(10)));
const unik = (daftar, jarak) => daftar.sort((p, q) => p - q).filter((x, i, d) => !i || x - d[i - 1] > jarak);

function gantiTanda(g, a, b) {
  const h = (b - a) / LANGKAH;
  // The offset keeps sample points away from round numbers, where asymptotes usually sit.
  const mulai = a - h * 0.37;
  const hasil = [];
  let [x0, y0] = [mulai, g(mulai)];
  for (let i = 1; i <= LANGKAH + 1; i += 1) {
    const x = mulai + i * h;
    const y = g(x);
    if (y === 0) hasil.push(x);
    else if (y0 * y < 0) hasil.push(belah(g, x0, x));
    [x0, y0] = [x, y];
  }
  return hasil.filter((x) => x >= a - h * 1e-6 && x <= b + h * 1e-6);
}

export function ekstrem(f, a, b) {
  const h = (b - a) / LANGKAH;
  const g = (x) => turunan(f, x);
  return unik(gantiTanda(g, a, b).filter((x) => Math.abs(g(x)) < 1e-3 * Math.max(1, Math.abs(f(x)))), h)
    .map((x) => ({ x: rapi(x), y: rapi(f(x)), jenis: g(x - h) > 0 && g(x + h) < 0 ? 'maks' : g(x - h) < 0 && g(x + h) > 0 ? 'min' : null }))
    .filter((p) => p.jenis);
}

export function akarFungsi(f, a, b) {
  const h = (b - a) / LANGKAH;
  // A sign change across an asymptote is not a root: |f| grows there instead of shrinking.
  const silang = gantiTanda(f, a, b).filter((x) => Math.abs(f(x)) < 1e-6 * Math.max(1, Math.abs(f(x - h)), Math.abs(f(x + h))));
  const singgung = ekstrem(f, a, b).filter((p) => Math.abs(p.y) < 1e-9).map((p) => p.x);
  return unik([...silang, ...singgung], h).map(rapi);
}

function simpson(f, a, b, n) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i += 1) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}

/** Returns NaN when the sum does not settle, which happens across an asymptote. */
export function integral(f, a, b) {
  const [kasar, halus] = [simpson(f, a, b, LANGKAH), simpson(f, a, b, LANGKAH * 2 + 6)];
  return Math.abs(kasar - halus) <= 1e-3 * Math.max(1, Math.abs(halus)) ? rapi(halus) : NaN;
}

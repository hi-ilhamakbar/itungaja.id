// Expression engine shared by every calculator. It never uses eval, so input stays data.
export class GalatHitung extends Error {
  constructor(kode, rinci = '') {
    super(`${kode} ${rinci}`.trim());
    this.kode = kode;
    this.rinci = rinci;
  }
}
const gagal = (kode, rinci) => { throw new GalatHitung(kode, rinci); };

const bulat = (...n) => n.every((x) => Number.isSafeInteger(x) && x >= 0) || gagal('domain');
function faktorial(n) {
  bulat(n);
  let h = 1;
  for (let i = 2; i <= n && h < Infinity; i += 1) h *= i;
  return h;
}
function permutasi(n, r) {
  bulat(n, r);
  if (r > n) return 0;
  let h = 1;
  for (let i = 0; i < r && h < Infinity; i += 1) h *= n - i;
  return h;
}
function kombinasi(n, r) {
  bulat(n, r);
  if (r > n) return 0;
  const k = Math.min(r, n - r);
  let h = 1;
  for (let i = 1; i <= k && h < Infinity; i += 1) h = (h * (n - k + i)) / i;
  return Math.round(h);
}
const fpb = (a, b) => (b ? fpb(b, a % b) : a);
const akar = (x, n) => (x < 0 && Math.abs(n % 2) === 1 ? -((-x) ** (1 / n)) : x ** (1 / n));

const LINGKARAN = { deg: 360, grad: 400, rad: 2 * Math.PI };
// Quarter turns are exact, so sin(180°) is 0 and tan(90°) has no value.
function trigonometri(fungsi) {
  return (x, sudut) => {
    const seperempat = x / (LINGKARAN[sudut] / 4);
    const dekat = Math.round(seperempat);
    if (Math.abs(seperempat - dekat) < 1e-14 * Math.max(1, Math.abs(dekat))) {
      const q = ((dekat % 4) + 4) % 4;
      const sin = [0, 1, 0, -1][q];
      const cos = [1, 0, -1, 0][q];
      if (fungsi === 'tan') return cos ? 0 : NaN;
      return fungsi === 'sin' ? sin : cos;
    }
    return Math[fungsi]((x / LINGKARAN[sudut]) * 2 * Math.PI);
  };
}
const balik = (fungsi) => (x, sudut) => (Math[fungsi](x) / (2 * Math.PI)) * LINGKARAN[sudut];

// name: [minimum arguments, maximum arguments, function]. Angle functions receive the unit last.
const FUNGSI = new Map(Object.entries({
  sin: [1, 1, trigonometri('sin')], cos: [1, 1, trigonometri('cos')], tan: [1, 1, trigonometri('tan')],
  asin: [1, 1, balik('asin')], acos: [1, 1, balik('acos')], atan: [1, 1, balik('atan')],
  sinh: [1, 1, Math.sinh], cosh: [1, 1, Math.cosh], tanh: [1, 1, Math.tanh],
  asinh: [1, 1, Math.asinh], acosh: [1, 1, Math.acosh], atanh: [1, 1, Math.atanh],
  ln: [1, 1, Math.log], exp: [1, 1, Math.exp],
  log: [1, 2, (x, b) => (typeof b === 'number' ? Math.log(x) / Math.log(b) : Math.log10(x))],
  sqrt: [1, 1, Math.sqrt], cbrt: [1, 1, Math.cbrt], root: [2, 2, akar],
  abs: [1, 1, Math.abs], floor: [1, 1, Math.floor], ceil: [1, 1, Math.ceil], int: [1, 1, Math.trunc],
  round: [1, 2, (x, d) => { const p = 10 ** (typeof d === 'number' ? d : 0); return Math.round((x + Number.EPSILON * x) * p) / p; }],
  deg: [1, 1, (x) => (x * 180) / Math.PI], rad: [1, 1, (x) => (x * Math.PI) / 180],
  min: [1, 99, (...x) => Math.min(...x.slice(0, -1))], max: [1, 99, (...x) => Math.max(...x.slice(0, -1))],
  gcd: [2, 2, (a, b) => { bulat(a, b); return fpb(a, b); }],
  lcm: [2, 2, (a, b) => { bulat(a, b); return a && b ? (a / fpb(a, b)) * b : 0; }],
  fact: [1, 1, faktorial], npr: [2, 2, permutasi], ncr: [2, 2, kombinasi],
  rnd: [0, 0, () => Math.random()],
}));
const TETAPAN = new Map([['pi', Math.PI], ['π', Math.PI], ['e', Math.E], ['phi', (1 + Math.sqrt(5)) / 2], ['φ', (1 + Math.sqrt(5)) / 2]]);
const KATA = new Set(['mod', 'and', 'or', 'not']);

const ANGKA = {
  // A dot followed by exactly three digits groups thousands: 1.500 is 1500, 0.125 stays a fraction.
  id: /^(?:[1-9]\d{0,2}(?:\.\d{3})+(?![\d.])(?:,\d+)?|\d+(?:[.,]\d+)?|[.,]\d+)(?:E[+-]?\d+)?/,
  en: /^(?:[1-9]\d{0,2}(?:,\d{3})+(?![\d,])(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+)(?:E[+-]?\d+)?/,
  kode: /^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/,
};
function keAngka(teks, lokal) {
  if (lokal === 'kode') return Number(teks);
  if (lokal === 'en') return Number(teks.replaceAll(',', ''));
  const ribuan = /^[1-9]\d{0,2}(\.\d{3})+(?![\d.])/.test(teks);
  return Number((ribuan ? teks.replaceAll('.', '') : teks).replace(',', '.'));
}

function pecahNama(kata, dikenal) {
  const hasil = [];
  for (let sisa = kata; sisa;) {
    let n = sisa.length;
    while (n && !dikenal(sisa.slice(0, n))) n -= 1;
    if (!n) gagal('nama', kata);
    hasil.push(sisa.slice(0, n));
    sisa = sisa.slice(n);
  }
  return hasil;
}

function token(teks, lokal, variabel) {
  const kode = lokal === 'kode';
  const hasil = [];
  let s = teks.replace(/[×·∙]/g, '*').replace(/[−–—]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3')
    .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/≠/g, '<>');
  s = kode ? s : s.replace(/[÷:]/g, '/');
  const dikenal = (k) => FUNGSI.has(k) || TETAPAN.has(k) || KATA.has(k) || variabel.includes(k);
  while ((s = s.trimStart())) {
    let m;
    if ((m = ANGKA[lokal].exec(s))) hasil.push({ t: 'n', v: keAngka(m[0], lokal) });
    else if ((m = /^(?:<=|>=|<>|==|!=|\*\*|[-+*/^%!()=<>√;])/.exec(s))) hasil.push({ t: m[0] === '**' ? '^' : m[0] });
    else if (lokal !== 'id' && (m = /^,/.exec(s))) hasil.push({ t: ';' });
    else if (kode && (m = /^[a-z_]\w*/i.exec(s))) hasil.push({ t: 'k', v: m[0].toLowerCase() });
    else if (!kode && (m = /^[PC](?![a-z])/.exec(s))) hasil.push({ t: m[0] });
    else if (!kode && (m = /^[a-zπφ]+/i.exec(s))) hasil.push(...pecahNama(m[0].toLowerCase(), dikenal).map((v) => ({ t: 'k', v })));
    else gagal('sintaks');
    s = s.slice(m[0].length);
  }
  return hasil.map((x) => (x.t === 'k' && KATA.has(x.v) ? { t: x.v } : x));
}

/**
 * Parses text into a tree. `lokal` is 'id' (1.500,25), 'en' (1,500.25) or 'kode' (plain program syntax).
 * `variabel` lists the names allowed besides functions and constants.
 */
export function urai(teks, { lokal = 'kode', variabel = [] } = {}) {
  if (teks.length > 2000) gagal('sintaks');
  const tk = token(teks, lokal, variabel);
  let i = 0;
  let dalam = 0;
  const intip = () => tk[i]?.t;
  const ambil = (...jenis) => (jenis.includes(intip()) ? tk[i++].t : null);
  const wajib = (jenis) => ambil(jenis) ?? gagal('sintaks');
  const dua = (op, a, b) => ({ t: 'b', op, a, b });
  const kiri = (bawah, ...ops) => () => {
    let a = bawah();
    for (let op; (op = ambil(...ops));) a = dua(op, a, bawah());
    return a;
  };

  function dasar() {
    const x = tk[i];
    if (!x) return gagal('sintaks');
    i += 1;
    if (x.t === 'n') return { t: 'n', v: x.v };
    if (x.t === '(') {
      const isi = ekspresi();
      // A missing closing bracket at the very end is forgiven, as on a pocket calculator.
      if (i < tk.length) wajib(')');
      return { ...isi, kurung: true };
    }
    if (x.t === '√') return { t: 'f', nama: 'sqrt', arg: [pangkat()] };
    if (x.t !== 'k') return gagal('sintaks');
    if (FUNGSI.has(x.v) && !(lokal === 'kode' && intip() !== '(')) {
      let arg = [];
      if (ambil('(')) {
        if (intip() !== ')') do arg.push(ekspresi()); while (ambil(';'));
        if (i < tk.length) wajib(')');
      } else if (x.v !== 'rnd') arg = [pangkat()];
      const [min, maks] = FUNGSI.get(x.v);
      if (arg.length < min || arg.length > maks) gagal('argumen');
      return { t: 'f', nama: x.v, arg };
    }
    return { t: 'v', nama: x.v };
  }
  function akhiran() {
    let a = dasar();
    for (let op; (op = ambil('!', '%'));) a = { t: 'u', op, a };
    return a;
  }
  function pangkat() {
    const a = akhiran();
    return ambil('^') ? dua('^', a, tanda()) : a;
  }
  function tanda() {
    if ((dalam += 1) > 200) gagal('sintaks');
    const hasil = ambil('-') ? { t: 'u', op: '-', a: tanda() } : ambil('+') ? tanda() : pangkat();
    dalam -= 1;
    return hasil;
  }
  const pilih = kiri(tanda, 'P', 'C');
  function kali() {
    let a = pilih();
    for (;;) {
      const op = ambil('*', '/', 'mod');
      if (op) a = dua(op, a, pilih());
      else if (lokal !== 'kode' && ['n', 'k', '(', '√'].includes(intip())) a = dua('*', a, pilih());
      else return a;
    }
  }
  const tambah = kiri(kali, '+', '-');
  const banding = kiri(tambah, '=', '==', '<>', '!=', '<', '>', '<=', '>=');
  const bukan = () => (ambil('not') ? { t: 'u', op: 'not', a: bukan() } : banding());
  const dan = kiri(bukan, 'and');
  const atau = kiri(dan, 'or');
  function ekspresi() {
    if ((dalam += 1) > 200) gagal('sintaks');
    const hasil = atau();
    dalam -= 1;
    return hasil;
  }
  const pohon = ekspresi();
  if (i < tk.length) gagal('sintaks');
  return pohon;
}

// Cancels rounding dust, so 0.1 + 0.2 - 0.3 is 0.
function jumlah(a, b) {
  const h = a + b;
  return Math.abs(h) < 1e-15 * Math.max(Math.abs(a), Math.abs(b)) ? 0 : h;
}
const OPERASI = {
  '+': jumlah,
  '-': (a, b) => jumlah(a, -b),
  '*': (a, b) => a * b,
  '/': (a, b) => (b === 0 ? gagal('nol') : a / b),
  mod: (a, b) => (b === 0 ? gagal('nol') : a - b * Math.floor(a / b)),
  '^': (a, b) => (a === 0 && b < 0 ? gagal('nol') : a ** b),
  P: permutasi,
  C: kombinasi,
  '=': (a, b) => Number(a === b), '==': (a, b) => Number(a === b),
  '<>': (a, b) => Number(a !== b), '!=': (a, b) => Number(a !== b),
  '<': (a, b) => Number(a < b), '>': (a, b) => Number(a > b), '<=': (a, b) => Number(a <= b), '>=': (a, b) => Number(a >= b),
  and: (a, b) => Number(a !== 0 && b !== 0), or: (a, b) => Number(a !== 0 || b !== 0),
};

const persen = (n) => n.t === 'u' && n.op === '%';

/** Evaluates a tree. `nilai` is a Map of variables; `sudut` is 'deg', 'rad' or 'grad'. */
export function nilaiPohon(n, nilai = new Map(), sudut = 'rad') {
  const h = (x) => nilaiPohon(x, nilai, sudut);
  switch (n.t) {
    case 'n': return n.v;
    case 'v': return nilai.get(n.nama) ?? TETAPAN.get(n.nama) ?? gagal('nama', n.nama);
    case 'f': return FUNGSI.get(n.nama)[2](...n.arg.map(h), ...(n.arg.length ? [sudut] : []));
    case 'u':
      if (n.op === '-') return -h(n.a);
      if (n.op === '%') return h(n.a) / 100;
      if (n.op === 'not') return Number(h(n.a) === 0);
      return faktorial(h(n.a));
    default: {
      const a = h(n.a);
      // Shop maths: 200 + 10% is 220, not 200.1.
      const b = (n.op === '+' || n.op === '-') && persen(n.b) ? a * h(n.b) : h(n.b);
      return OPERASI[n.op](a, b);
    }
  }
}

export function pastikan(x) {
  if (Number.isNaN(x)) gagal('domain');
  if (!Number.isFinite(x)) gagal('besar');
  return x;
}

export function hitung(teks, { nilai = new Map(), sudut, ...opsi } = {}) {
  return pastikan(nilaiPohon(urai(teks, { variabel: [...nilai.keys()], ...opsi }), nilai, sudut));
}

export function format(x, lokal, desimal = 10) {
  if (x === 0) return '0';
  const besar = Math.abs(x);
  if (besar >= 1e15 || besar < 1e-9) {
    const s = String(Number(x.toPrecision(12))).replace('e+', 'e');
    const [m, p] = (s.includes('e') ? s : Number(s).toExponential().replace('e+', 'e')).split('e');
    return `${lokal === 'id' ? m.replace('.', ',') : m}E${p}`.replace('-', '−');
  }
  const rapi = Number(x.toPrecision(14));
  return new Intl.NumberFormat(lokal === 'id' ? 'id-ID' : 'en-GB', { maximumFractionDigits: besar < 1e-3 ? 14 : desimal }).format(rapi).replace('-', '−');
}

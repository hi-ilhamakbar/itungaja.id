import { nilaiPohon, pastikan, urai } from './mesin.js';

const BATAS_LANGKAH = 300_000;
const BATAS_KELUARAN = 1000;

export class GalatProgram extends Error {
  constructor(kode, baris, rinci = '') {
    super(`${kode} @${baris} ${rinci}`);
    Object.assign(this, { kode, baris, rinci });
  }
}

function pisahKoma(teks) {
  const hasil = [''];
  let kurung = 0;
  let kutip = false;
  for (const c of teks) {
    if (c === '"') kutip = !kutip;
    if (!kutip) kurung += (c === '(') - (c === ')');
    if (c === ',' && !kutip && !kurung) hasil.push('');
    else hasil[hasil.length - 1] += c;
  }
  return hasil.map((s) => s.trim());
}

/** Compiles a small BASIC dialect into nested statements. */
export function susun(sumber) {
  const masukan = [];
  const akar = [];
  const tumpuk = [{ jenis: 'akar', isi: akar }];
  sumber.split(/\r?\n/).forEach((mentah, idx) => {
    const baris = idx + 1;
    const galat = (kode, rinci) => { throw new GalatProgram(kode, baris, rinci); };
    const pohon = (s) => { try { return urai(s); } catch (e) { return galat(e.kode ?? 'sintaks', e.rinci); } };
    const kini = () => tumpuk.at(-1);
    const tambah = (p) => { kini().isi.push({ ...p, baris }); return p; };
    const tutup = (jenis) => { if (!jenis.includes(kini().jenis)) galat('blok'); tumpuk.pop(); };

    function perintah(s) {
      let m;
      if (!s || /^(rem\b|')/i.test(s)) return;
      if ((m = /^input\s+([a-z_]\w*)(?:\s*,?\s*"([^"]*)")?$/i.exec(s))) {
        masukan.push({ nama: m[1].toLowerCase(), label: m[2] ?? m[1] });
      } else if ((m = /^print\b\s*(.*)$/i.exec(s))) {
        tambah({ p: 'cetak', isi: m[1] ? pisahKoma(m[1]).map((x) => (/^"[^"]*"$/.test(x) ? x.slice(1, -1) : pohon(x))) : [] });
      } else if ((m = /^if\s+(.+?)\s+then\b\s*(.*)$/i.exec(s))) {
        const p = tambah({ p: 'jika', syarat: pohon(m[1]), ya: [], tidak: [] });
        tumpuk.push({ jenis: 'if', isi: p.ya, p });
        if (m[2]) {
          const [ya, tidak] = m[2].split(/\s+else\s+/i);
          perintah(ya);
          if (tidak) { kini().isi = p.tidak; perintah(tidak); }
          if (kini().p !== p) galat('blok');
          tumpuk.pop();
        }
      } else if (/^else$/i.test(s)) {
        if (kini().jenis !== 'if') galat('blok');
        Object.assign(kini(), { jenis: 'else', isi: kini().p.tidak });
      } else if (/^end\s*if$/i.test(s)) tutup(['if', 'else']);
      else if ((m = /^for\s+([a-z_]\w*)\s*=\s*(.+?)\s+to\s+(.+?)(?:\s+step\s+(.+))?$/i.exec(s))) {
        const p = tambah({ p: 'untuk', nama: m[1].toLowerCase(), dari: pohon(m[2]), sampai: pohon(m[3]), langkah: pohon(m[4] ?? '1'), isi: [] });
        tumpuk.push({ jenis: 'for', isi: p.isi });
      } else if (/^next(\s+[a-z_]\w*)?$/i.test(s)) tutup(['for']);
      else if ((m = /^while\s+(.+)$/i.exec(s))) {
        const p = tambah({ p: 'selama', syarat: pohon(m[1]), isi: [] });
        tumpuk.push({ jenis: 'while', isi: p.isi });
      } else if (/^(wend|end\s*while)$/i.test(s)) tutup(['while']);
      else if (/^(end|stop)$/i.test(s)) tambah({ p: 'selesai' });
      else if ((m = /^(?:let\s+)?([a-z_]\w*)\s*=\s*(.+)$/i.exec(s))) tambah({ p: 'isi', nama: m[1].toLowerCase(), nilai: pohon(m[2]) });
      else galat('perintah', s);
    }
    perintah(mentah.trim());
  });
  if (tumpuk.length > 1) throw new GalatProgram('belumTutup', sumber.split(/\r?\n/).length, tumpuk.at(-1).jenis.toUpperCase());
  return { masukan, isi: akar };
}

/** Runs a compiled program. `masukan` maps INPUT names to numbers; `format` turns numbers into text. */
export function jalankan({ isi }, masukan, format) {
  const nilai = new Map(masukan);
  const keluaran = [];
  const SELESAI = Symbol('selesai');
  let langkah = 0;

  function blok(daftar) {
    for (const s of daftar) {
      const galat = (kode, rinci) => { throw new GalatProgram(kode, s.baris, rinci); };
      const h = (n) => {
        if ((langkah += 1) > BATAS_LANGKAH) galat('lama');
        try { return pastikan(nilaiPohon(n, nilai)); } catch (e) { return galat(e.kode ?? 'sintaks', e.rinci); }
      };
      if (s.p === 'isi') nilai.set(s.nama, h(s.nilai));
      else if (s.p === 'cetak') {
        if (keluaran.length >= BATAS_KELUARAN) galat('lama');
        keluaran.push(s.isi.map((x) => (typeof x === 'string' ? x : format(h(x)))).join(' '));
      } else if (s.p === 'jika') {
        if (blok(h(s.syarat) ? s.ya : s.tidak) === SELESAI) return SELESAI;
      } else if (s.p === 'untuk') {
        const [dari, sampai, tiap] = [h(s.dari), h(s.sampai), h(s.langkah)];
        if (tiap === 0) galat('langkahNol');
        // Counting steps avoids drift with fractional STEP values.
        const kali = Math.floor((sampai - dari) / tiap + 1e-9);
        for (let k = 0; k <= kali; k += 1) {
          if ((langkah += 1) > BATAS_LANGKAH) galat('lama');
          nilai.set(s.nama, dari + k * tiap);
          if (blok(s.isi) === SELESAI) return SELESAI;
        }
      } else if (s.p === 'selama') {
        while (h(s.syarat)) if (blok(s.isi) === SELESAI) return SELESAI;
      } else return SELESAI;
    }
    return undefined;
  }
  blok(isi);
  return keluaran;
}

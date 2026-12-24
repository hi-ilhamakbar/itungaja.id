const HURUF = { ø: 'o', ł: 'l', đ: 'd', ı: 'i', æ: 'a', œ: 'o', ð: 'd', ə: 'e', ħ: 'h' };

export const polos = (teks) => teks.toLowerCase().replace(/[øłđıæœðəħ]/g, (h) => HURUF[h])
  .normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Must match huruf() in scripts/buat-data-lokasi.py, which names the files.
export const hurufAwal = (teks) => polos(teks).match(/[a-z]/)?.[0] ?? '_';

export function bacaBandara({ zona, isi }) {
  return isi.map((baris) => {
    const [kode, bandara, nama, negara, z] = baris.split('|');
    return { kode, bandara, nama: nama || bandara, negara, zona: zona[z], cari: polos(`${nama} ${bandara}`) };
  });
}

export function bacaKota({ zona, isi, besar }) {
  return isi.map((baris, i) => {
    const [nama, negara, z] = baris.split('|');
    return { nama, negara, zona: zona[z], besar: i < besar, cari: polos(nama) };
  });
}

// Small towns often share a name with a big city or airport, so they come last.
export function cariLokasi(teks, bandara, kota, maks = 12) {
  const q = polos(teks);
  if (q.length < 2) return [];
  const awal = kota.filter((k) => k.cari.startsWith(q));
  const besar = awal.filter((k) => k.besar);
  const pas = (k) => k.cari === q;
  const kata = q.split(' ');
  return [...new Set([
    ...bandara.filter((b) => b.kode.toLowerCase() === q),
    ...besar.filter(pas),
    ...besar.slice(0, 4),
    ...bandara.filter((b) => polos(b.nama) === q),
    ...bandara.filter((b) => kata.every((w) => ` ${b.cari}`.includes(` ${w}`))).slice(0, 5),
    ...awal.filter(pas),
    ...awal,
  ])].slice(0, maks);
}

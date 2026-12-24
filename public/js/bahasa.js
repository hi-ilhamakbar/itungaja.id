export const en = document.documentElement.lang === 'en';
export const lokal = en ? 'en' : 'id';
export const kode = en ? 'en-GB' : 'id-ID';
export const t = (id, inggris) => (en ? inggris : id);

const GALAT = {
  sintaks: t('Penulisannya belum lengkap atau keliru.', 'The expression is incomplete or mistyped.'),
  nama: t('Nama ini tidak dikenal: ', 'Unknown name: '),
  argumen: t('Jumlah angka di dalam kurung tidak sesuai. Pisahkan dengan titik koma (;).', 'Wrong number of values in the brackets. Separate them with a semicolon (;).'),
  nol: t('Tidak bisa dibagi nol.', 'Cannot divide by zero.'),
  domain: t('Tidak ada hasil bilangan real untuk nilai ini.', 'There is no real result for this value.'),
  besar: t('Hasilnya terlalu besar.', 'The result is too large.'),
};
export const pesanGalat = (e) => (GALAT[e.kode] ? GALAT[e.kode] + (e.kode === 'nama' ? e.rinci : '') : GALAT.sintaks);

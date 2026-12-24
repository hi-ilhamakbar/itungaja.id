const sen = (x) => Math.round((x + Number.EPSILON * x) * 100) / 100;

/** Turns one typed entry into a tape line. "10%" is a percentage of the running total. */
export function catat(rumus, op, nama, hitung) {
  const bersih = rumus.trim();
  const persen = /^[^+\-−×*÷/]*%$/.test(bersih);
  return { nama, rumus: bersih, op, persen, nilai: hitung(bersih) };
}

/** Rounds every line to 2 decimals first, so the printed lines always add up to the printed total. */
export function jumlahkan(entri) {
  let total = 0;
  const baris = entri.map((b) => {
    const nilai = sen(b.persen ? total * b.nilai : b.nilai);
    total = sen(b.op === '+' ? total + nilai : total - nilai);
    return { ...b, nilai };
  });
  return { baris, total };
}

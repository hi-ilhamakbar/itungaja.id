// Storage can be full or blocked (private windows), so callers get false instead of an exception.
export function simpan(kunci, nilai) {
  try { localStorage.setItem(kunci, JSON.stringify(nilai)); return true; } catch { return false; }
}
export function muat(kunci, bawaan) {
  try { return JSON.parse(localStorage.getItem(kunci)) ?? bawaan; } catch { return bawaan; }
}

import { labelUtc } from './zona-waktu.js';

document.querySelector('#tahun').textContent = new Date().getFullYear();

const angka = document.querySelector('#jam-angka');
const utc = document.querySelector('#jam-utc');

function detak() {
  const kini = new Date();
  const teks = [kini.getHours(), kini.getMinutes(), kini.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
  [...teks].forEach((huruf, i) => {
    const lama = angka.children[i];
    if (lama?.textContent === huruf) return;
    // A fresh element restarts the CSS roll-in, so only changed digits move.
    const baru = document.createElement('span');
    baru.textContent = huruf;
    if (lama) lama.replaceWith(baru);
    else angka.append(baru);
  });
  utc.textContent = `(${labelUtc(-kini.getTimezoneOffset())})`;
  // Aim at the next full second, so the clock never drifts.
  setTimeout(detak, 1000 - (Date.now() % 1000));
}

angka.replaceChildren();
detak();

const menu = document.querySelector('#menu');
document.addEventListener('click', (e) => { if (!menu.contains(e.target) || e.target.closest('#menu a')) menu.open = false; });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !menu.open) return;
  menu.open = false;
  menu.querySelector('summary').focus();
});

# itungaja.id

Situs statis berisi rumus, trik, dan kalkulator. Tanpa framework dan tanpa proses build: isi folder `public/` langsung siap dipasang.

```bash
npm start   # http://localhost:8000
npm test    # cek rumus, halaman, dan tautan
```

## Pasang ke cPanel

`.cpanel.yml` menyalin isi `public/` ke `public_html/itungaja.id` lewat Git™ Version Control.

1. Clone repo ada di `repositories/itungaja.id`, dibuat lewat cPanel > Git™ Version Control. Jangan diubah manual.
2. Buka Manage > Pull or Deploy, klik **Update from Remote**, lalu **Deploy HEAD Commit**. Ulangi langkah ini tiap ada perubahan.

Jangan arahkan `.cpanel.yml` ke `public_html` langsung, karena domain lain ada di sana. File di `public_html/itungaja.id` yang namanya sama, termasuk `.htaccess`, akan ditimpa. Aktifkan SSL sebelum deploy karena `.htaccess` mengalihkan semua kunjungan ke HTTPS.

Setelah domain aktif, daftarkan `https://itungaja.id/sitemap.xml` di Google Search Console.

## Menambah atau mengubah halaman

Isi halaman ditulis langsung di `<main>` pada file HTML-nya. Head, header, menu, footer, daftar di beranda, dan sitemap dibuat dari satu daftar di `scripts/halaman.js`, jadi jangan diubah di file HTML.

1. Buat dua file, versi Indonesia dan Inggris, berisi `<main id="isi">…</main>`.
2. Tambahkan halamannya ke `HALAMAN` di `scripts/halaman.js`.
3. Jalankan `npm run halaman`, lalu `npm start` dan `node scripts/buat-og.js <nama>` untuk gambar link preview (butuh Playwright).

`npm test` gagal kalau ada halaman yang belum diperbarui atau tautan yang putus.

## Mesin hitung

`public/js/mesin.js` membaca dan menghitung ekspresi tanpa `eval`. Dipakai oleh kalkulator saku, ilmiah, grafik, program, cetak, kurs, keuangan, dan pindai soal.

Pindai soal memakai Tesseract.js 7 di `public/vendor/tesseract` (Apache-2.0), yang berjalan di perangkat pengunjung. Karena itu `.htaccess` mengizinkan `wasm-unsafe-eval`.

Bendera di `public/flags` berasal dari circle-flags (MIT).

## Data zona waktu

Kota dan bandara ada di `public/data/`. Untuk memperbaruinya, jalankan `pip install airportsdata geonamescache`, lalu `python3 scripts/buat-data-lokasi.py`. Aturan zona waktunya sendiri memakai data bawaan browser.

## Tarif pajak IMEI

Tarif ada di `public/js/hitung-imei.js` dan mengikuti PMK 34/2025. Kurs diambil browser pengunjung dari Coinbase, dengan ExchangeRate-API sebagai cadangan (`public/js/kurs.js`). Kalau sumbernya diganti, ubah juga `connect-src` di `public/.htaccess` dan `KURS` di `scripts/halaman.js`.

Kalau aturan atau kurs contoh berubah, perbarui juga teks dan tabel di halamannya. `npm test` akan gagal bila tabelnya tidak cocok.

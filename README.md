# itungaja.id

Situs statis berisi rumus, trik, dan kalkulator. Tanpa framework dan tanpa proses build: isi folder `public/` langsung siap dipasang.

```bash
npm start   # http://localhost:8000
npm test    # cek rumus dan tabel contoh
```

## Pasang ke cPanel

`.cpanel.yml` menyalin isi `public/` ke `public_html/itungaja.id` lewat Git™ Version Control.

1. Clone repo ada di `repositories/itungaja.id`, dibuat lewat cPanel > Git™ Version Control. Jangan diubah manual.
2. Buka Manage > Pull or Deploy, klik **Update from Remote**, lalu **Deploy HEAD Commit**. Ulangi langkah ini tiap ada perubahan.

Jangan arahkan `.cpanel.yml` ke `public_html` langsung, karena domain lain ada di sana. File di `public_html/itungaja.id` yang namanya sama, termasuk `.htaccess`, akan ditimpa. Aktifkan SSL sebelum deploy karena `.htaccess` mengalihkan semua kunjungan ke HTTPS.

Setelah domain aktif, daftarkan `https://itungaja.id/sitemap.xml` di Google Search Console.

## Menambah rumus

1. Salin `public/pajak-imei/` dan versi Inggrisnya `public/en/imei-tax/` ke folder baru, lalu ganti judul, deskripsi, canonical, `hreflang`, `og:url`, dan JSON-LD.
2. Tambahkan tautannya di menu semua halaman, daftar di beranda, dan `public/sitemap.xml`.

## Data zona waktu

Kota dan bandara ada di `public/data/`. Untuk memperbaruinya, jalankan `pip install airportsdata geonamescache`, lalu `python3 scripts/buat-data-lokasi.py`. Aturan zona waktunya sendiri memakai data bawaan browser.

## Tarif pajak IMEI

Tarif ada di `public/js/hitung-imei.js` dan mengikuti PMK 34/2025. Kurs diambil browser pengunjung dari Coinbase, dengan ExchangeRate-API sebagai cadangan (`public/js/kurs.js`). Kalau sumbernya diganti, ubah juga `connect-src` di `public/.htaccess` dan kedua halaman kalkulator.

Kalau aturan atau kurs contoh berubah, perbarui juga teks dan tabel di halamannya. `npm test` akan gagal bila tabelnya tidak cocok.

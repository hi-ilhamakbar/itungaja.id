# itungaja.id

Situs statis berisi rumus, trik, dan kalkulator. Tanpa framework dan tanpa proses build: isi folder `public/` langsung siap dipasang.

```bash
npm start   # http://localhost:8000
npm test    # cek rumus dan tabel contoh
```

## Pasang ke hosting

Arahkan folder publikasi ke `public/`. File `_headers` (header keamanan) dibaca otomatis oleh Cloudflare Pages dan Netlify. Di hosting lain, salin isinya ke pengaturan server.

Setelah domain aktif, daftarkan `https://itungaja.id/sitemap.xml` di Google Search Console.

## Menambah rumus

1. Salin `public/pajak-imei/` ke folder baru, lalu ganti judul, deskripsi, canonical, `og:url`, dan JSON-LD.
2. Tambahkan tautannya di menu semua halaman, daftar di beranda, dan `public/sitemap.xml`.

## Tarif pajak IMEI

Tarif ada di `public/js/hitung-imei.js` dan mengikuti PMK 34/2025. Kurs diambil browser pengunjung dari Coinbase, dengan ExchangeRate-API sebagai cadangan (`public/js/kurs.js`). Kalau sumbernya diganti, ubah juga `connect-src` di `public/_headers` dan `public/pajak-imei/index.html`.

Kalau aturan atau kurs contoh berubah, perbarui juga teks dan tabel di halamannya. `npm test` akan gagal bila tabelnya tidak cocok.

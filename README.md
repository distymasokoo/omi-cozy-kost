# Website OMI Cozy Kost

Sistem informasi OMI Cozy Kost berdasarkan laporan *Perancangan dan Implementasi Database Sistem
Informasi Manajemen Omi Cozy Kos*. Frontend React, backend Vercel Functions (`api/`), database
PostgreSQL `omi_cozy_kost` di Neon.

Versi online (otomatis diperbarui setiap push ke `main`):
- Vercel: https://omi-cozy-kost.vercel.app (website + API)
- GitHub Pages: https://distymasokoo.github.io/omi-cozy-kost/ (website; data dari API Vercel)

## Menjalankan di laptop

Butuh Node.js 18 atau lebih baru.

```powershell
cd "omi-cozy-kost"
npm install
npx vercel env pull .env.local   # mengambil DATABASE_URL dan AUTH_SECRET
npm run dev:api                  # API di http://localhost:3001/api
npm run dev                      # website di http://localhost:5173 (/api diteruskan ke API lokal)
```

> Catatan Windows: proyek memakai `@rollup/wasm-node` dan `esbuild-wasm` (lihat `overrides` di
> `package.json`) karena kebijakan Application Control di laptop ini memblokir binary native
> bundler. Jangan hapus bagian `overrides`.

## Halaman

| Aktor (laporan BAB 1.2) | Rute | Isi |
|---|---|---|
| Calon penghuni | `/` | Informasi kost, tipe kamar, fasilitas, tata letak (peta kode kamar), cara pemesanan, Google Maps |
| | `/kamar`, `/kamar/:kode` | Daftar kamar dari database, filter tipe/status/kode, urut harga, detail kamar, tombol Order |
| | `/pemesanan` | Alur pemesanan, kamar dipilih, form yang menyusun pesan Order ke WhatsApp admin |
| Penghuni & admin | `/masuk` | Login penghuni (nama lengkap + nomor kamar booking Dipesan/Aktif) dan admin (username + password) |
| Penghuni | `/penghuni/...` | Informasi sewa, tagihan & pembayaran (bayar tagihan, pembayaran awal, bukti tambahan/unggah ulang, riwayat), pengaduan, pengajuan keluar |
| Admin | `/admin/...` | Ringkasan (view `vw_dashboard_kost`), kamar/tipe/fasilitas, penghuni, booking, tagihan, verifikasi pembayaran, metode pembayaran, pengaduan, pengajuan keluar |

## Backend (`api/`)

- `api/index.js` satu function untuk semua rute `/api/*`; logika di `api/_lib/app.js`.
- `GET /api/<tabel>`: tipe_kamar, kamar, fasilitas, fasilitas_kamar terbuka untuk umum; tabel lain
  butuh login. Penghuni hanya menerima data miliknya sendiri.
- `POST /api/login`, `GET /api/sesi`, `GET /api/kontak` (nomor WhatsApp admin dari `admin.no_telepon`),
  `GET /api/ringkasan`, `POST /api/<tabel>`, `PATCH /api/<tabel>/<id>`, `GET /api/bukti_pembayaran/<id>/file`.
- Aturan bisnis dijalankan database (trigger): sinkronisasi status kamar & penghuni, validasi kamar
  Tidak Aktif, proses pengajuan keluar, validasi pembayaran tagihan, tagihan Lunas setelah verifikasi.
- `proses_tagihan_bulanan(CURRENT_DATE)` dipanggil backend setiap kali tagihan atau ringkasan dibaca.
- Bukti baru pada pembayaran Ditolak mengembalikan pembayaran ke Menunggu Verifikasi.
- File bukti pembayaran (gambar/PDF, maks. 3 MB) disimpan sebagai data URL di kolom `file_bukti`.
- Zona waktu database `Asia/Jakarta`. Variabel lingkungan: `DATABASE_URL` dan `AUTH_SECRET`.

## Data di database

Dipulihkan dari file `DB OMI fix` milik pemilik: 13 tabel, 4 view, function & trigger, 2 tipe kamar,
10 kamar (201–205, 301–305), 18 fasilitas, fasilitas kamar, 1 metode pembayaran, dan akun admin.
Tabel transaksi kosong (tanpa data uji coba).

## Yang belum tersedia

- **Foto kamar** — kartu kamar menampilkan "Foto kamar belum tersedia".
- **Denah bangunan** — komponen `DenahKos` punya prop `denah` yang tinggal diisi.
- **Fasilitas kamar 205** — belum dicatat di tabel `fasilitas_kamar`.

## Lokasi

Link resmi `https://maps.app.goo.gl/ahqizAcwUBxQhvWn8` dibuka Google Maps sebagai tempat
"Griya Puri Sengkaling Dermo" dengan pin di `-7.9252303, 112.5847051` (dipakai untuk embed di
`src/config.js`).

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
| Penghuni & admin | `/masuk` | Login penghuni (nama lengkap + nomor kamar booking yang berjalan, BAB 7.2) dan admin (username + password) |
| Penghuni | `/penghuni/...` | Informasi sewa, pembayaran (kirim pembayaran + bukti, bukti tambahan, riwayat), pengaduan, pengajuan keluar |
| Admin | `/admin/...` | Ringkasan, kamar/tipe/fasilitas, penghuni, booking, verifikasi pembayaran, metode pembayaran, pengaduan, pengajuan keluar |

## Backend (`api/`)

- `api/index.js` satu function untuk semua rute `/api/*`; logika di `api/_lib/app.js`.
- `GET /api/<tabel>`: tipe_kamar, kamar, fasilitas, fasilitas_kamar terbuka untuk umum; tabel lain
  butuh login. Penghuni hanya menerima data miliknya sendiri.
- `POST /api/login`, `GET /api/sesi`, `POST /api/<tabel>`, `PATCH /api/<tabel>/<id>`,
  `GET /api/bukti_pembayaran/<id>/file`.
- Aturan bisnis: verifikasi pembayaran mencatat `admin_id` dan `tanggal_verifikasi`; pengajuan keluar
  yang disetujui membuat booking Selesai dan penghuni Tidak Aktif bila tidak punya booking
  Dipesan/Aktif lain. Anti double booking dijaga constraint database.
- File bukti pembayaran (gambar/PDF, maks. 3 MB) disimpan sebagai data URL di kolom `file_bukti`.
- Variabel lingkungan: `DATABASE_URL` (dari integrasi Neon) dan `AUTH_SECRET` (penanda tangan token login).

## Data di database

Disalin dari file `DB OMI` milik pemilik: struktur 12 tabel, tipe kamar, 13 kamar, 18 fasilitas,
fasilitas kamar, dan akun admin. Data uji coba (penghuni tes, metode demo, booking, pembayaran,
pengaduan, pengajuan keluar simulasi) sengaja tidak disalin, sehingga tabel transaksi kosong.

## Perbedaan database dengan laporan (website mengikuti database)

- Tabel `admin` berisi `username` dan `password_hash` (bcrypt), tanpa `nama_admin`.
- `penghuni.no_telepon` dan `pengajuan_keluar.tanggal_keluar` boleh kosong.
- `nama_fasilitas` berbahasa Indonesia dengan nomor id berbeda dari laporan; Deluxe mendapat Tempat tidur.

## Yang belum tersedia

- **Nomor WhatsApp admin** — isi `KONTAK.whatsappAdmin` di `src/config.js` (format `62…`).
- **Foto kamar** — kartu kamar menampilkan "Foto kamar belum tersedia".
- **Denah bangunan** — komponen `DenahKos` punya prop `denah` yang tinggal diisi.

## Lokasi

Link resmi `https://maps.app.goo.gl/ahqizAcwUBxQhvWn8` dibuka Google Maps sebagai tempat
"Griya Puri Sengkaling Dermo" dengan pin di `-7.9252303, 112.5847051` (dipakai untuk embed di
`src/config.js`).

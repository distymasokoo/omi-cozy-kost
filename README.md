# Website OMI Cozy Kost (frontend)

Frontend sistem informasi OMI Cozy Kost berdasarkan laporan *Perancangan dan Implementasi
Database Sistem Informasi Manajemen Omi Cozy Kos*. **Belum terhubung ke database SQL.**

Versi online:
- Vercel: https://omi-cozy-kost.vercel.app (deploy ulang: `npx vercel deploy --prod`)
- GitHub Pages: https://distymasokoo.github.io/omi-cozy-kost/ (otomatis setiap push ke `main`)

## Menjalankan

Butuh Node.js 18 atau lebih baru.

```powershell
cd "omi-cozy-kost"
npm install
npm run dev
```

Buka alamat yang ditampilkan (default `http://localhost:5173`).

Build produksi: `npm run build`, lalu `npm run preview`.

> Catatan Windows: proyek memakai `@rollup/wasm-node` dan `esbuild-wasm` (lihat `overrides` di
> `package.json`) karena kebijakan Application Control di laptop ini memblokir binary native
> bundler. Jangan hapus bagian `overrides`.

## Halaman

| Aktor (laporan BAB 1.2) | Rute | Isi |
|---|---|---|
| Calon penghuni | `/` | Informasi kost, tipe kamar, fasilitas, tata letak (peta kode kamar), cara pemesanan, Google Maps |
| | `/kamar`, `/kamar/:kode` | Daftar 13 kamar, filter tipe/status/kode, urut harga, detail kamar, tombol Order |
| | `/pemesanan` | Alur pemesanan, kamar dipilih, form yang menyusun pesan Order ke WhatsApp admin |
| Penghuni & admin | `/masuk` | Login penghuni (nama lengkap + nomor kamar, BAB 7.2) dan admin (username) |
| Penghuni | `/penghuni/...` | Informasi sewa, pembayaran (metode, kirim pembayaran + bukti, bukti tambahan, riwayat), pengaduan, pengajuan keluar |
| Admin | `/admin/...` | Ringkasan, kamar/tipe/fasilitas, penghuni, booking, verifikasi pembayaran, metode pembayaran, pengaduan, pengajuan keluar |

## Sumber data

- `src/data/schema.js` — 12 tabel dan atributnya persis seperti laporan (BAB 4.4 & 5.3), termasuk nilai CHECK.
- `src/data/referensi.js` — hanya data yang tercantum di laporan: tipe kamar, 13 kode kamar, harga, fasilitas.
  `status_kamar` sengaja `null` (tampil "Menunggu data") karena kondisi kamar sebenarnya belum ada.
- Tidak ada data penghuni, booking, pembayaran, pengaduan, atau pengajuan keluar. Semua tabel tersebut kosong.

## Yang belum tersedia (sengaja dikosongkan)

- **Nomor WhatsApp admin** — isi `KONTAK.whatsappAdmin` di `src/config.js` (format `62…`).
  Selama kosong, tombol Order menampilkan keterangan bahwa nomor belum tersedia.
- **Foto kamar** — kartu kamar menampilkan "Foto kamar belum tersedia".
- **Denah bangunan** — komponen `DenahKos` punya prop `denah` (format dijelaskan di file) yang
  tinggal diisi setelah denah resmi ada. Saat ini hanya peta kode kamar yang ditampilkan.

## Lokasi

Link resmi `https://maps.app.goo.gl/ahqizAcwUBxQhvWn8` dibuka Google Maps sebagai tempat
"Griya Puri Sengkaling Dermo" dengan pin di `-7.9252303, 112.5847051`. Koordinat itu diambil dari
URL hasil pengalihan link resmi dan dipakai untuk embed (`src/config.js`). Tombol "Lihat di Google
Maps" memakai link resmi apa adanya.

## Integrasi database nanti

Semua halaman mengambil dan menyimpan data lewat `src/services/api.js`:

- `list(tabel)`, `get(tabel, id)`, `create(tabel, data)`, `update(tabel, id, data)`,
  `uploadBukti(file)`, `login(peran, kredensial)`, `kamarLengkap()`.
- Saat ini `create/update/uploadBukti/login` melempar `MenungguIntegrasiError`, sehingga form
  memvalidasi isian lalu menampilkan "akan aktif setelah website terhubung ke database SQL".
- Saat backend siap, ganti isi fungsi tersebut dengan pemanggilan API. Nama tabel dan atribut
  sudah sama dengan database sehingga halaman tidak perlu dibangun ulang.

## Catatan ketidaksesuaian di laporan

- Query BAB 5.4.4 untuk fasilitas Deluxe memakai rentang id 2–5 dan 7–10, sehingga "Tempat tidur"
  (id 1) tidak ikut. Tabel 2.2, 3.2 (1NF) dan 3.4.3 mencantumkan Tempat tidur untuk Deluxe, jadi
  website mengikuti tabel tersebut. Perlu dicek saat SQL final dibuat.
- Tabel 2.2 tidak memuat baris AC, tetapi teks BAB 2, tabel 1NF, dan SQL mencantumkan AC untuk
  Deluxe; website mengikuti SQL.
- `nama_fasilitas` di SQL berbahasa Inggris (`Bed`, `Wardrobe`, …); website menampilkan label
  Indonesia dari tabel laporan dan tetap memakai nilai SQL sebagai data.

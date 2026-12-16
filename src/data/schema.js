// Struktur 13 tabel database PostgreSQL omi_cozy_kost (file "DB OMI fix" dari pemilik),
// sesuai laporan final "Perancangan dan Implementasi Database Sistem Informasi
// Manajemen Omi Cozy Kos" (BAB 4.2).
//
// Properti kolom:
//   name      : nama atribut di database
//   label     : label tampilan
//   type      : serial | varchar | char | text | numeric | date | timestamp | boolean | int
//   max       : panjang maksimum (VARCHAR(n) / CHAR(n))
//   required  : NOT NULL
//   unique    : UNIQUE
//   pk / fk   : primary key / foreign key (fk berisi tabel rujukan)
//   options   : nilai CHECK ... IN (...)
//   default   : nilai DEFAULT
//   pattern   : CHECK berbasis regex

export const STATUS = {
  penghuni: ['Aktif', 'Tidak Aktif'],
  kamar: ['Tersedia', 'Terisi', 'Dipesan', 'Tidak Aktif'],
  jenisFasilitas: ['Kamar', 'Umum'],
  booking: ['Dipesan', 'Aktif', 'Selesai', 'Dibatalkan'],
  pembayaran: ['Menunggu Verifikasi', 'Terverifikasi', 'Ditolak'],
  pengaduan: ['Menunggu', 'Diproses', 'Selesai', 'Ditolak'],
  pengajuanKeluar: ['Menunggu', 'Disetujui', 'Ditolak'],
  tagihan: ['Belum Dibayar', 'Terlambat', 'Lunas', 'Dibatalkan'],
};

export const SCHEMA = {
  admin: {
    label: 'Admin',
    pk: ['admin_id'],
    columns: [
      { name: 'admin_id', label: 'ID Admin', type: 'serial', pk: true },
      { name: 'username', label: 'Username', type: 'varchar', max: 50, required: true, unique: true },
      { name: 'password_hash', label: 'Password', type: 'text' },
      { name: 'no_telepon', label: 'No. Telepon', type: 'varchar', max: 20 },
    ],
  },
  penghuni: {
    label: 'Penghuni',
    pk: ['penghuni_id'],
    columns: [
      { name: 'penghuni_id', label: 'ID Penghuni', type: 'serial', pk: true },
      { name: 'nama_penghuni', label: 'Nama Penghuni', type: 'varchar', max: 100, required: true },
      { name: 'no_telepon', label: 'No. Telepon', type: 'varchar', max: 20 },
      { name: 'status_penghuni', label: 'Status Penghuni', type: 'varchar', max: 20, required: true, options: STATUS.penghuni, default: 'Aktif' },
    ],
  },
  tipe_kamar: {
    label: 'Tipe Kamar',
    pk: ['tipe_id'],
    columns: [
      { name: 'tipe_id', label: 'ID Tipe', type: 'serial', pk: true },
      { name: 'nama_tipe', label: 'Nama Tipe', type: 'varchar', max: 50, required: true, unique: true },
      { name: 'harga_sewa', label: 'Harga Sewa', type: 'numeric', required: true, min: 0 },
    ],
  },
  kamar: {
    label: 'Kamar',
    pk: ['kode_kamar'],
    columns: [
      { name: 'kode_kamar', label: 'Kode Kamar', type: 'char', max: 3, required: true, pk: true, pattern: '^[0-9]{3}$' },
      { name: 'tipe_id', label: 'Tipe Kamar', type: 'int', required: true, fk: 'tipe_kamar' },
      { name: 'status_kamar', label: 'Status Kamar', type: 'varchar', max: 20, required: true, options: STATUS.kamar, default: 'Tersedia' },
    ],
  },
  fasilitas: {
    label: 'Fasilitas',
    pk: ['fasilitas_id'],
    columns: [
      { name: 'fasilitas_id', label: 'ID Fasilitas', type: 'serial', pk: true },
      { name: 'nama_fasilitas', label: 'Nama Fasilitas', type: 'varchar', max: 100, required: true },
      { name: 'jenis_fasilitas', label: 'Jenis Fasilitas', type: 'varchar', max: 20, required: true, options: STATUS.jenisFasilitas },
    ],
  },
  fasilitas_kamar: {
    label: 'Fasilitas Kamar',
    pk: ['kode_kamar', 'fasilitas_id'],
    columns: [
      { name: 'kode_kamar', label: 'Kode Kamar', type: 'char', max: 3, required: true, pk: true, fk: 'kamar' },
      { name: 'fasilitas_id', label: 'ID Fasilitas', type: 'int', required: true, pk: true, fk: 'fasilitas' },
    ],
  },
  booking: {
    label: 'Booking',
    pk: ['booking_id'],
    columns: [
      { name: 'booking_id', label: 'ID Booking', type: 'serial', pk: true },
      { name: 'penghuni_id', label: 'Penghuni', type: 'int', required: true, fk: 'penghuni' },
      { name: 'kode_kamar', label: 'Kamar', type: 'char', max: 3, required: true, fk: 'kamar' },
      { name: 'admin_id', label: 'Admin Pencatat', type: 'int', required: true, fk: 'admin' },
      { name: 'tanggal_mulai', label: 'Tanggal Mulai', type: 'date', required: true },
      { name: 'tanggal_selesai', label: 'Tanggal Selesai', type: 'date', help: 'Boleh dikosongkan bila masa sewa belum memiliki tanggal berakhir.' },
      { name: 'status_booking', label: 'Status Booking', type: 'varchar', max: 20, required: true, options: STATUS.booking, default: 'Dipesan' },
    ],
  },
  metode_pembayaran: {
    label: 'Metode Pembayaran',
    pk: ['metode_id'],
    columns: [
      { name: 'metode_id', label: 'ID Metode', type: 'serial', pk: true },
      { name: 'nama_metode', label: 'Nama Metode', type: 'varchar', max: 50, required: true },
      { name: 'jenis_metode', label: 'Jenis Metode', type: 'varchar', max: 30, required: true },
      { name: 'nomor_rekening', label: 'Nomor Rekening', type: 'varchar', max: 50 },
      { name: 'nama_pemilik', label: 'Nama Pemilik', type: 'varchar', max: 100 },
      { name: 'instruksi_pembayaran', label: 'Instruksi Pembayaran', type: 'text' },
      { name: 'status_aktif', label: 'Status Aktif', type: 'boolean', required: true, default: true },
    ],
  },
  pembayaran: {
    label: 'Pembayaran',
    pk: ['pembayaran_id'],
    columns: [
      { name: 'pembayaran_id', label: 'ID Pembayaran', type: 'serial', pk: true },
      { name: 'booking_id', label: 'Booking', type: 'int', required: true, fk: 'booking' },
      { name: 'metode_id', label: 'Metode Pembayaran', type: 'int', required: true, fk: 'metode_pembayaran' },
      { name: 'admin_id', label: 'Admin Verifikator', type: 'int', fk: 'admin' },
      { name: 'jumlah_bayar', label: 'Jumlah Bayar', type: 'numeric', required: true, minExclusive: 0 },
      { name: 'tanggal_bayar', label: 'Tanggal Bayar', type: 'date', required: true },
      { name: 'status_pembayaran', label: 'Status Pembayaran', type: 'varchar', max: 30, required: true, options: STATUS.pembayaran, default: 'Menunggu Verifikasi' },
      { name: 'tanggal_verifikasi', label: 'Tanggal Verifikasi', type: 'timestamp' },
      { name: 'tagihan_id', label: 'Tagihan', type: 'int', fk: 'tagihan' },
    ],
  },
  bukti_pembayaran: {
    label: 'Bukti Pembayaran',
    pk: ['bukti_id'],
    columns: [
      { name: 'bukti_id', label: 'ID Bukti', type: 'serial', pk: true },
      { name: 'pembayaran_id', label: 'Pembayaran', type: 'int', required: true, fk: 'pembayaran' },
      { name: 'file_bukti', label: 'File Bukti', type: 'text', required: true },
      { name: 'tanggal_upload', label: 'Tanggal Upload', type: 'timestamp', required: true, default: 'CURRENT_TIMESTAMP' },
      { name: 'keterangan', label: 'Keterangan', type: 'text' },
    ],
  },
  pengaduan: {
    label: 'Pengaduan',
    pk: ['pengaduan_id'],
    columns: [
      { name: 'pengaduan_id', label: 'ID Pengaduan', type: 'serial', pk: true },
      { name: 'penghuni_id', label: 'Penghuni', type: 'int', required: true, fk: 'penghuni' },
      { name: 'admin_id', label: 'Admin Penangan', type: 'int', fk: 'admin' },
      { name: 'isi_pengaduan', label: 'Isi Pengaduan', type: 'text', required: true },
      { name: 'tanggal_pengaduan', label: 'Tanggal Pengaduan', type: 'timestamp', required: true, default: 'CURRENT_TIMESTAMP' },
      { name: 'status_pengaduan', label: 'Status Pengaduan', type: 'varchar', max: 20, required: true, options: STATUS.pengaduan, default: 'Menunggu' },
    ],
  },
  pengajuan_keluar: {
    label: 'Pengajuan Keluar',
    pk: ['pengajuan_id'],
    columns: [
      { name: 'pengajuan_id', label: 'ID Pengajuan', type: 'serial', pk: true },
      { name: 'booking_id', label: 'Booking', type: 'int', required: true, fk: 'booking' },
      { name: 'admin_id', label: 'Admin Pemroses', type: 'int', fk: 'admin' },
      { name: 'tanggal_pengajuan', label: 'Tanggal Pengajuan', type: 'date', required: true },
      { name: 'tanggal_keluar', label: 'Tanggal Keluar', type: 'date' },
      { name: 'alasan', label: 'Alasan', type: 'text' },
      { name: 'status_verifikasi', label: 'Status Verifikasi', type: 'varchar', max: 20, required: true, options: STATUS.pengajuanKeluar, default: 'Menunggu' },
    ],
  },
  tagihan: {
    label: 'Tagihan',
    pk: ['tagihan_id'],
    columns: [
      { name: 'tagihan_id', label: 'ID Tagihan', type: 'serial', pk: true },
      { name: 'booking_id', label: 'Booking', type: 'int', required: true, fk: 'booking' },
      { name: 'periode_bulan', label: 'Periode Bulan', type: 'date', required: true },
      { name: 'tanggal_jatuh_tempo', label: 'Tanggal Jatuh Tempo', type: 'date', required: true },
      { name: 'jumlah_tagihan', label: 'Jumlah Tagihan', type: 'numeric', required: true, minExclusive: 0 },
      { name: 'status_tagihan', label: 'Status Tagihan', type: 'varchar', max: 30, required: true, options: STATUS.tagihan, default: 'Belum Dibayar' },
      { name: 'tanggal_pelunasan', label: 'Tanggal Pelunasan', type: 'date' },
      { name: 'catatan_admin', label: 'Catatan Admin', type: 'text' },
      { name: 'created_at', label: 'Dibuat', type: 'timestamp' },
      { name: 'updated_at', label: 'Diperbarui', type: 'timestamp' },
    ],
  },
};

/** Ambil definisi kolom berdasarkan nama tabel dan atribut. */
export function kolom(tabel, nama) {
  const c = SCHEMA[tabel]?.columns.find((x) => x.name === nama);
  if (!c) throw new Error(`Kolom ${tabel}.${nama} tidak ada di skema laporan`);
  return c;
}

/** Ambil beberapa kolom sekaligus, dengan override properti tampilan. */
export function kolomList(tabel, names, overrides = {}) {
  return names.map((n) => ({ ...kolom(tabel, n), ...(overrides[n] || {}) }));
}

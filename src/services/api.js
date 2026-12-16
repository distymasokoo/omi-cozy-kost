// Lapisan akses data.
//
// SAAT INI WEBSITE BELUM TERHUBUNG KE DATABASE SQL.
// - Tabel referensi (tipe_kamar, kamar, fasilitas, fasilitas_kamar) dibaca dari
//   data yang tercantum di laporan (src/data/referensi.js).
// - Tabel transaksi (admin, penghuni, booking, metode_pembayaran, pembayaran,
//   bukti_pembayaran, pengaduan, pengajuan_keluar) selalu mengembalikan daftar kosong.
// - Operasi simpan/ubah tidak menyimpan apa pun; fungsi melempar
//   MenungguIntegrasiError agar antarmuka menampilkan keterangan yang jujur.
//
// Cara integrasi: ganti isi fungsi di bawah dengan pemanggilan REST API backend
// (mis. fetch(`${API_BASE_URL}/${tabel}`)). Nama tabel dan atribut sudah sama
// dengan skema laporan sehingga komponen halaman tidak perlu diubah.

import { TIPE_KAMAR, KAMAR, FASILITAS, FASILITAS_KAMAR } from '../data/referensi.js';
import { SCHEMA } from '../data/schema.js';

export const DB_TERHUBUNG = false;
export const API_BASE_URL = ''; // diisi saat backend tersedia

export class MenungguIntegrasiError extends Error {
  constructor(aksi = 'Penyimpanan data') {
    super(`${aksi} akan aktif setelah website terhubung ke database SQL.`);
    this.name = 'MenungguIntegrasiError';
  }
}

const REFERENSI = {
  tipe_kamar: TIPE_KAMAR,
  kamar: KAMAR,
  fasilitas: FASILITAS,
  fasilitas_kamar: FASILITAS_KAMAR,
};

function cekTabel(tabel) {
  if (!SCHEMA[tabel]) throw new Error(`Tabel "${tabel}" tidak ada di rancangan database`);
}

/** SELECT * FROM <tabel> */
export async function list(tabel) {
  cekTabel(tabel);
  return REFERENSI[tabel] ? REFERENSI[tabel].map((r) => ({ ...r })) : [];
}

/** SELECT * FROM <tabel> WHERE <pk> = id */
export async function get(tabel, id) {
  const rows = await list(tabel);
  const pk = SCHEMA[tabel].pk[0];
  return rows.find((r) => String(r[pk]) === String(id)) || null;
}

/** INSERT INTO <tabel> */
export async function create(tabel /* , data */) {
  cekTabel(tabel);
  throw new MenungguIntegrasiError(`Penyimpanan data ${SCHEMA[tabel].label.toLowerCase()}`);
}

/** UPDATE <tabel> SET ... WHERE <pk> = id */
export async function update(tabel /* , id, data */) {
  cekTabel(tabel);
  throw new MenungguIntegrasiError(`Perubahan data ${SCHEMA[tabel].label.toLowerCase()}`);
}

/** Upload file bukti pembayaran (file_bukti menyimpan lokasi file). */
export async function uploadBukti(/* file */) {
  throw new MenungguIntegrasiError('Unggah bukti pembayaran');
}

/** Autentikasi (admin: username; penghuni: nama lengkap + nomor kamar sesuai laporan BAB 7.2). */
export async function login(/* peran, kredensial */) {
  throw new MenungguIntegrasiError('Proses masuk');
}

// ---------- Query gabungan (setara contoh query BAB 5.8) ----------

/** 5.8.1 + 5.8.2: informasi kamar beserta tipe, harga, dan fasilitasnya. */
export async function kamarLengkap() {
  const [kamar, tipe, fasilitas, fk] = await Promise.all([
    list('kamar'),
    list('tipe_kamar'),
    list('fasilitas'),
    list('fasilitas_kamar'),
  ]);
  return kamar.map((k) => {
    const t = tipe.find((x) => x.tipe_id === k.tipe_id);
    const ids = fk.filter((x) => x.kode_kamar === k.kode_kamar).map((x) => x.fasilitas_id);
    return {
      ...k,
      nama_tipe: t?.nama_tipe ?? null,
      harga_sewa: t?.harga_sewa ?? null,
      fasilitas: fasilitas.filter((f) => ids.includes(f.fasilitas_id)),
    };
  });
}

export async function fasilitasUmum() {
  return (await list('fasilitas')).filter((f) => f.jenis_fasilitas === 'Umum');
}

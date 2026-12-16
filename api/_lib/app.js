// Logika REST API OMI Cozy Kost di atas database omi_cozy_kost (PostgreSQL).
// Nama tabel dan kolom mengikuti database apa adanya. Aturan bisnis yang sudah
// dijalankan database (trigger sinkronisasi status kamar/penghuni, proses
// pengajuan keluar, validasi pembayaran tagihan, status tagihan lunas) tidak
// diulang di sini; API hanya meneruskan perubahan dan pesan dari database.
import { q, transaksi } from './db.js';
import { buatToken, bacaToken } from './auth.js';

const AKTIF = "('Dipesan','Aktif')";
const MAKS_FILE = 3 * 1024 * 1024; // batas body Vercel ±4,5 MB

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const tolak = (status, msg) => {
  throw new HttpError(status, msg);
};

// Kolom yang boleh dibaca dari tiap tabel (password_hash dan isi file tidak pernah dikirim dalam daftar).
const KOLOM = {
  admin: ['admin_id', 'username', 'no_telepon'],
  penghuni: ['penghuni_id', 'nama_penghuni', 'no_telepon', 'status_penghuni'],
  tipe_kamar: ['tipe_id', 'nama_tipe', 'harga_sewa'],
  kamar: ['kode_kamar', 'tipe_id', 'status_kamar'],
  fasilitas: ['fasilitas_id', 'nama_fasilitas', 'jenis_fasilitas'],
  fasilitas_kamar: ['kode_kamar', 'fasilitas_id'],
  booking: ['booking_id', 'penghuni_id', 'kode_kamar', 'admin_id', 'tanggal_mulai', 'tanggal_selesai', 'status_booking'],
  metode_pembayaran: ['metode_id', 'nama_metode', 'jenis_metode', 'nomor_rekening', 'nama_pemilik', 'instruksi_pembayaran', 'status_aktif'],
  pembayaran: ['pembayaran_id', 'booking_id', 'metode_id', 'admin_id', 'jumlah_bayar', 'tanggal_bayar', 'status_pembayaran', 'tanggal_verifikasi', 'tagihan_id'],
  bukti_pembayaran: ['bukti_id', 'pembayaran_id', 'tanggal_upload', 'keterangan'],
  pengaduan: ['pengaduan_id', 'penghuni_id', 'admin_id', 'isi_pengaduan', 'tanggal_pengaduan', 'status_pengaduan'],
  pengajuan_keluar: ['pengajuan_id', 'booking_id', 'admin_id', 'tanggal_pengajuan', 'tanggal_keluar', 'alasan', 'status_verifikasi'],
  tagihan: ['tagihan_id', 'booking_id', 'periode_bulan', 'tanggal_jatuh_tempo', 'jumlah_tagihan', 'status_tagihan', 'tanggal_pelunasan', 'catatan_admin', 'created_at', 'updated_at'],
};
const PK = {
  admin: 'admin_id', penghuni: 'penghuni_id', tipe_kamar: 'tipe_id', kamar: 'kode_kamar', fasilitas: 'fasilitas_id',
  booking: 'booking_id', metode_pembayaran: 'metode_id', pembayaran: 'pembayaran_id', bukti_pembayaran: 'bukti_id',
  pengaduan: 'pengaduan_id', pengajuan_keluar: 'pengajuan_id', tagihan: 'tagihan_id',
};
const URUT = {
  kamar: 'kode_kamar', fasilitas_kamar: 'kode_kamar, fasilitas_id', tipe_kamar: 'tipe_id', fasilitas: 'fasilitas_id',
  admin: 'admin_id', metode_pembayaran: 'metode_id', tagihan: 'periode_bulan DESC, tagihan_id DESC',
};
const PUBLIK = new Set(['tipe_kamar', 'kamar', 'fasilitas', 'fasilitas_kamar']);

// Filter baris untuk penghuni: hanya data miliknya sendiri.
const BOOKING_SAYA = 'SELECT booking_id FROM booking WHERE penghuni_id = $1';
const LINGKUP_PENGHUNI = {
  penghuni: 'penghuni_id = $1',
  booking: 'penghuni_id = $1',
  pembayaran: `booking_id IN (${BOOKING_SAYA})`,
  bukti_pembayaran: `pembayaran_id IN (SELECT pembayaran_id FROM pembayaran WHERE booking_id IN (${BOOKING_SAYA}))`,
  pengaduan: 'penghuni_id = $1',
  pengajuan_keluar: `booking_id IN (${BOOKING_SAYA})`,
  tagihan: `booking_id IN (${BOOKING_SAYA})`,
  metode_pembayaran: 'status_aktif',
};

function ambil(body, kolom) {
  const out = {};
  for (const k of kolom) if (k in body) out[k] = body[k] === '' ? null : body[k];
  return out;
}

async function insert(run, tabel, data) {
  const k = Object.keys(data);
  if (!k.length) tolak(400, 'Tidak ada data yang dikirim.');
  const rows = await run(
    `INSERT INTO ${tabel} (${k.join(', ')}) VALUES (${k.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING ${PK[tabel] || '*'}`,
    Object.values(data)
  );
  return rows[0];
}

async function ubah(run, tabel, id, data, syaratTambahan = '') {
  const k = Object.keys(data);
  if (!k.length) tolak(400, 'Tidak ada perubahan yang dikirim.');
  const rows = await run(
    `UPDATE ${tabel} SET ${k.map((c, i) => `${c} = $${i + 1}`).join(', ')} WHERE ${PK[tabel]} = $${k.length + 1} ${syaratTambahan} RETURNING ${PK[tabel]}`,
    [...Object.values(data), id]
  );
  if (!rows.length) tolak(404, 'Data tidak ditemukan atau sudah diproses.');
  return rows[0];
}

function fileValid(f) {
  if (typeof f !== 'string' || !/^data:(image\/[a-z0-9.+-]+|application\/pdf);base64,/i.test(f))
    tolak(400, 'File bukti harus berupa gambar atau PDF.');
  if (f.length * 0.75 > MAKS_FILE) tolak(400, 'Ukuran file bukti maksimal 3 MB.');
  return f;
}

async function milikPenghuni(run, bookingId, penghuniId) {
  const r = await run('SELECT 1 FROM booking WHERE booking_id = $1 AND penghuni_id = $2', [bookingId, penghuniId]);
  if (!r.length) tolak(403, 'Booking tersebut bukan milik Anda.');
}

// Laporan BAB 5.6: function tagihan dipanggil secara berkala oleh backend.
// Dijalankan setiap kali data tagihan atau ringkasan dibaca (aman diulang:
// tagihan yang sudah ada tidak dibuat dua kali).
const prosesTagihan = () => q('SELECT proses_tagihan_bulanan(CURRENT_DATE)');

/* ------------------------------- Handler ------------------------------- */

async function login(body) {
  if (body.peran === 'admin') {
    const r = await q(
      'SELECT admin_id, username, no_telepon FROM admin WHERE username = $1 AND password_hash IS NOT NULL AND password_hash = crypt($2, password_hash)',
      [String(body.username || ''), String(body.password || '')]
    );
    if (!r.length) tolak(401, 'Username atau password salah.');
    const user = r[0];
    return { token: buatToken({ peran: 'admin', id: user.admin_id }), peran: 'admin', user };
  }
  if (body.peran === 'penghuni') {
    // Penghuni masuk dengan nama lengkap dan kode kamar dari booking yang sedang berjalan.
    const r = await q(
      `SELECT DISTINCT p.penghuni_id, p.nama_penghuni, p.no_telepon, p.status_penghuni
         FROM penghuni p JOIN booking b ON b.penghuni_id = p.penghuni_id
        WHERE lower(trim(p.nama_penghuni)) = lower(trim($1)) AND b.kode_kamar = $2 AND b.status_booking IN ${AKTIF}`,
      [String(body.nama_penghuni || ''), String(body.kode_kamar || '')]
    );
    if (!r.length) tolak(401, 'Nama atau nomor kamar tidak cocok dengan booking yang sedang berjalan.');
    if (r.length > 1) tolak(409, 'Ditemukan lebih dari satu penghuni dengan data tersebut. Hubungi admin.');
    const user = r[0];
    return { token: buatToken({ peran: 'penghuni', id: user.penghuni_id }), peran: 'penghuni', user };
  }
  tolak(400, 'Peran tidak dikenal.');
}

async function daftar(tabel, sesi) {
  if (!KOLOM[tabel]) tolak(404, 'Tabel tidak ditemukan.');
  const urut = URUT[tabel] || `${PK[tabel]} DESC`;
  const kolom = KOLOM[tabel].join(', ');
  if (tabel === 'tagihan' && sesi) await prosesTagihan();
  if (PUBLIK.has(tabel) || sesi?.peran === 'admin') {
    if (tabel === 'admin' && sesi?.peran !== 'admin') tolak(401, 'Silakan masuk sebagai admin.');
    return q(`SELECT ${kolom} FROM ${tabel} ORDER BY ${urut}`);
  }
  if (sesi?.peran === 'penghuni' && LINGKUP_PENGHUNI[tabel]) {
    const w = LINGKUP_PENGHUNI[tabel];
    return q(`SELECT ${kolom} FROM ${tabel} WHERE ${w} ORDER BY ${urut}`, w.includes('$1') ? [sesi.id] : []);
  }
  tolak(401, 'Silakan masuk terlebih dahulu.');
}

async function fileBukti(id, sesi) {
  if (!sesi) tolak(401, 'Silakan masuk terlebih dahulu.');
  const syarat = sesi.peran === 'admin' ? '' : `AND ${LINGKUP_PENGHUNI.bukti_pembayaran.replace('$1', '$2')}`;
  const r = await q(`SELECT file_bukti FROM bukti_pembayaran WHERE bukti_id = $1 ${syarat}`, sesi.peran === 'admin' ? [id] : [id, sesi.id]);
  if (!r.length) tolak(404, 'File tidak ditemukan.');
  return r[0];
}

// Status kamar mengikuti booking (trigger sinkronisasi_status_kamar); admin hanya
// menonaktifkan kamar ('Tidak Aktif') atau mengaktifkannya kembali ('Aktif').
const STATUS_DARI_BOOKING = `CASE
  WHEN EXISTS (SELECT 1 FROM booking b WHERE b.kode_kamar = $1 AND b.status_booking = 'Aktif') THEN 'Terisi'
  WHEN EXISTS (SELECT 1 FROM booking b WHERE b.kode_kamar = $1 AND b.status_booking = 'Dipesan') THEN 'Dipesan'
  ELSE 'Tersedia' END`;

async function simpanKamar(run, kode, body, baru) {
  const data = ambil(body, baru ? ['kode_kamar', 'tipe_id'] : ['tipe_id']);
  const k = baru ? data.kode_kamar : kode;
  if (baru) await insert(run, 'kamar', data);
  else if (Object.keys(data).length) await ubah(run, 'kamar', kode, data);
  if (body.status_kamar === 'Tidak Aktif') await run(`UPDATE kamar SET status_kamar = 'Tidak Aktif' WHERE kode_kamar = $1`, [k]);
  else if (body.status_kamar === 'Aktif') await run(`UPDATE kamar SET status_kamar = ${STATUS_DARI_BOOKING} WHERE kode_kamar = $1`, [k]);
  if (Array.isArray(body.fasilitas_id)) {
    await run('DELETE FROM fasilitas_kamar WHERE kode_kamar = $1', [k]);
    for (const f of body.fasilitas_id) await run('INSERT INTO fasilitas_kamar (kode_kamar, fasilitas_id) VALUES ($1, $2)', [k, f]);
  }
  return { kode_kamar: k };
}

async function tambah(tabel, body, sesi) {
  if (!sesi) tolak(401, 'Silakan masuk terlebih dahulu.');
  if (sesi.peran === 'admin') {
    switch (tabel) {
      case 'penghuni': return insert(q, tabel, ambil(body, ['nama_penghuni', 'no_telepon']));
      case 'tipe_kamar': return insert(q, tabel, ambil(body, ['nama_tipe', 'harga_sewa']));
      case 'fasilitas': return insert(q, tabel, ambil(body, ['nama_fasilitas', 'jenis_fasilitas']));
      case 'metode_pembayaran':
        return insert(q, tabel, ambil(body, ['nama_metode', 'jenis_metode', 'nomor_rekening', 'nama_pemilik', 'instruksi_pembayaran', 'status_aktif']));
      case 'kamar': return transaksi((run) => simpanKamar(run, null, body, true));
      case 'booking':
        return insert(q, tabel, { ...ambil(body, ['penghuni_id', 'kode_kamar', 'tanggal_mulai', 'tanggal_selesai', 'status_booking']), admin_id: sesi.id });
      case 'tagihan':
        return insert(q, tabel, ambil(body, ['booking_id', 'periode_bulan', 'tanggal_jatuh_tempo', 'jumlah_tagihan', 'catatan_admin']));
    }
  } else {
    const pid = sesi.id;
    switch (tabel) {
      case 'pengaduan':
        return insert(q, tabel, { isi_pengaduan: body.isi_pengaduan, penghuni_id: pid });
      case 'pengajuan_keluar':
        return transaksi(async (run) => {
          await milikPenghuni(run, body.booking_id, pid);
          return insert(run, tabel, ambil(body, ['booking_id', 'tanggal_keluar', 'alasan']));
        });
      case 'pembayaran':
        return transaksi(async (run) => {
          await milikPenghuni(run, body.booking_id, pid);
          // Pembayaran rutin terhubung ke tagihan (nominal harus penuh, diperiksa trigger);
          // pembayaran awal tidak memiliki tagihan_id.
          const p = await insert(run, tabel, ambil(body, ['booking_id', 'metode_id', 'jumlah_bayar', 'tanggal_bayar', 'tagihan_id']));
          if (body.file_bukti) {
            await insert(run, 'bukti_pembayaran', { pembayaran_id: p.pembayaran_id, file_bukti: fileValid(body.file_bukti), keterangan: body.keterangan ?? null });
          }
          return p;
        });
      case 'bukti_pembayaran':
        return transaksi(async (run) => {
          const r = await run(
            `SELECT status_pembayaran FROM pembayaran WHERE pembayaran_id = $1 AND booking_id IN (${BOOKING_SAYA.replace('$1', '$2')}) FOR UPDATE`,
            [body.pembayaran_id, pid]
          );
          if (!r.length) tolak(403, 'Pembayaran tersebut bukan milik Anda.');
          const b = await insert(run, tabel, { pembayaran_id: body.pembayaran_id, file_bukti: fileValid(body.file_bukti), keterangan: body.keterangan ?? null });
          // Laporan BAB 5.9: pembayaran yang ditolak dapat diunggah ulang buktinya pada data
          // pembayaran yang sama, lalu kembali menunggu verifikasi admin.
          if (r[0].status_pembayaran === 'Ditolak') {
            await run(
              `UPDATE pembayaran SET status_pembayaran = 'Menunggu Verifikasi', admin_id = NULL, tanggal_verifikasi = NULL WHERE pembayaran_id = $1`,
              [body.pembayaran_id]
            );
          }
          return b;
        });
    }
  }
  tolak(403, 'Anda tidak memiliki akses untuk menambah data ini.');
}

async function perbarui(tabel, id, body, sesi) {
  if (sesi?.peran !== 'admin') tolak(403, 'Hanya admin yang dapat mengubah data ini.');
  const aid = sesi.id;
  switch (tabel) {
    case 'penghuni': return ubah(q, tabel, id, ambil(body, ['nama_penghuni', 'no_telepon']));
    case 'tipe_kamar': return ubah(q, tabel, id, ambil(body, ['nama_tipe', 'harga_sewa']));
    case 'fasilitas': return ubah(q, tabel, id, ambil(body, ['nama_fasilitas', 'jenis_fasilitas']));
    case 'metode_pembayaran':
      return ubah(q, tabel, id, ambil(body, ['nama_metode', 'jenis_metode', 'nomor_rekening', 'nama_pemilik', 'instruksi_pembayaran', 'status_aktif']));
    case 'kamar': return transaksi((run) => simpanKamar(run, id, body, false));
    case 'booking': return ubah(q, tabel, id, ambil(body, ['kode_kamar', 'tanggal_mulai', 'tanggal_selesai', 'status_booking']));
    case 'tagihan':
      return ubah(q, tabel, id, ambil(body, ['periode_bulan', 'tanggal_jatuh_tempo', 'jumlah_tagihan', 'status_tagihan', 'catatan_admin']));
    case 'pengaduan': return ubah(q, tabel, id, { status_pengaduan: body.status_pengaduan, admin_id: aid });
    case 'pembayaran':
      // Verifikasi manual: Terverifikasi atau Ditolak, dicatat admin dan waktu verifikasinya.
      // Status tagihan terkait diperbarui oleh trigger trg_update_status_tagihan_lunas.
      if (!['Terverifikasi', 'Ditolak'].includes(body.status_pembayaran)) tolak(400, 'Status verifikasi tidak valid.');
      return q(
        `UPDATE pembayaran SET status_pembayaran = $1, admin_id = $2, tanggal_verifikasi = CURRENT_TIMESTAMP
          WHERE pembayaran_id = $3 AND status_pembayaran = 'Menunggu Verifikasi' RETURNING pembayaran_id`,
        [body.status_pembayaran, aid, id]
      ).then((r) => r[0] || tolak(404, 'Pembayaran tidak ditemukan atau sudah diverifikasi.'));
    case 'pengajuan_keluar': {
      // Booking diselesaikan oleh trigger trg_proses_pengajuan_keluar saat pengajuan disetujui.
      if (!['Disetujui', 'Ditolak'].includes(body.status_verifikasi)) tolak(400, 'Status verifikasi tidak valid.');
      const data = { status_verifikasi: body.status_verifikasi, admin_id: aid };
      if (body.tanggal_keluar) data.tanggal_keluar = body.tanggal_keluar;
      return ubah(q, tabel, id, data, "AND status_verifikasi = 'Menunggu'");
    }
  }
  tolak(403, 'Data ini tidak dapat diubah.');
}

const ATURAN = {
  chk_tanggal_booking: 'Tanggal selesai harus setelah tanggal mulai.',
  pembayaran_jumlah_bayar_check: 'Jumlah bayar harus lebih dari 0.',
  tipe_kamar_harga_sewa_check: 'Harga sewa harus lebih dari 0.',
  tagihan_jumlah_tagihan_check: 'Jumlah tagihan harus lebih dari 0.',
};
const UNIK = {
  uq_pembayaran_satu_tagihan: 'Tagihan ini sudah memiliki data pembayaran. Unggah bukti tambahan pada pembayaran tersebut.',
  unique_tagihan_periode: 'Booking ini sudah memiliki tagihan untuk periode tersebut.',
  uq_satu_pengajuan_keluar_disetujui: 'Booking ini sudah memiliki pengajuan keluar yang disetujui.',
  kamar_pkey: 'Kode kamar tersebut sudah ada.',
  tipe_kamar_nama_tipe_key: 'Nama tipe kamar tersebut sudah ada.',
};

// Pesan ramah untuk pelanggaran aturan database.
function pesanDb(e) {
  switch (e.code) {
    case 'P0001': return [400, e.message]; // RAISE EXCEPTION dari function/trigger database
    case '23P01': return [409, 'Kamar atau penghuni sudah memiliki booking Dipesan/Aktif pada periode tersebut.'];
    case '23505': return [409, UNIK[e.constraint] || 'Data dengan nilai tersebut sudah ada.'];
    case '23503': return [409, 'Data rujukan tidak ditemukan atau masih dipakai data lain.'];
    case '23502': return [400, `Kolom ${e.column} wajib diisi.`];
    case '23514': return [400, ATURAN[e.constraint] || `Data tidak memenuhi aturan database (${e.constraint}).`];
    case '22P02': case '22007': case '22008': case '22001': case '22003': return [400, 'Format data tidak valid.'];
    default: return null;
  }
}

// Nomor WhatsApp admin (kolom admin.no_telepon) untuk tombol Order, format 62xxxxxxxxxx.
async function kontak() {
  const r = await q("SELECT no_telepon FROM admin WHERE coalesce(no_telepon, '') <> '' ORDER BY admin_id LIMIT 1");
  const angka = String(r[0]?.no_telepon || '').replace(/\D/g, '');
  return { whatsapp: angka ? angka.replace(/^0/, '62') : null };
}

async function ringkasan(sesi) {
  if (sesi?.peran !== 'admin') tolak(401, 'Silakan masuk sebagai admin.');
  await prosesTagihan();
  return (await q('SELECT * FROM vw_dashboard_kost'))[0];
}

export async function handle({ method, path, body, req }) {
  const seg = path.split('/').filter(Boolean);
  const sesi = bacaToken(req);
  try {
    if (seg[0] === 'login' && method === 'POST') return [200, await login(body || {})];
    if (seg[0] === 'kontak' && method === 'GET') return [200, await kontak()];
    if (seg[0] === 'ringkasan' && method === 'GET') return [200, await ringkasan(sesi)];
    if (seg[0] === 'sesi' && method === 'GET') {
      if (!sesi) tolak(401, 'Sesi berakhir.');
      const user = sesi.peran === 'admin'
        ? (await q('SELECT admin_id, username, no_telepon FROM admin WHERE admin_id = $1', [sesi.id]))[0]
        : (await q('SELECT penghuni_id, nama_penghuni, no_telepon, status_penghuni FROM penghuni WHERE penghuni_id = $1', [sesi.id]))[0];
      if (!user) tolak(401, 'Sesi berakhir.');
      return [200, { peran: sesi.peran, user }];
    }
    const [tabel, id, sub] = seg;
    if (!tabel) return [200, { ok: true }];
    if (!KOLOM[tabel]) tolak(404, 'Tabel tidak ditemukan.');
    if (method === 'GET' && tabel === 'bukti_pembayaran' && id && sub === 'file') return [200, await fileBukti(id, sesi)];
    if (method === 'GET' && !id) return [200, await daftar(tabel, sesi)];
    if (method === 'POST' && !id) return [201, await tambah(tabel, body || {}, sesi)];
    if (method === 'PATCH' && id) return [200, await perbarui(tabel, id, body || {}, sesi)];
    tolak(405, 'Metode tidak didukung.');
  } catch (e) {
    if (e instanceof HttpError) return [e.status, { error: e.message }];
    const p = pesanDb(e);
    if (p) return [p[0], { error: p[1] }];
    console.error(e);
    return [e.status || 500, { error: e.status ? e.message : 'Terjadi kesalahan pada server.' }];
  }
}

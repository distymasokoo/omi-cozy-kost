// Logika REST API OMI Cozy Kost di atas database omi_cozy_kost (PostgreSQL).
// Nama tabel dan kolom mengikuti database apa adanya.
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
  admin: ['admin_id', 'username'],
  penghuni: ['penghuni_id', 'nama_penghuni', 'no_telepon', 'status_penghuni'],
  tipe_kamar: ['tipe_id', 'nama_tipe', 'harga_sewa'],
  kamar: ['kode_kamar', 'tipe_id', 'status_kamar'],
  fasilitas: ['fasilitas_id', 'nama_fasilitas', 'jenis_fasilitas'],
  fasilitas_kamar: ['kode_kamar', 'fasilitas_id'],
  booking: ['booking_id', 'penghuni_id', 'kode_kamar', 'admin_id', 'tanggal_mulai', 'tanggal_selesai', 'status_booking'],
  metode_pembayaran: ['metode_id', 'nama_metode', 'jenis_metode', 'nomor_rekening', 'nama_pemilik', 'instruksi_pembayaran', 'status_aktif'],
  pembayaran: ['pembayaran_id', 'booking_id', 'metode_id', 'admin_id', 'jumlah_bayar', 'tanggal_bayar', 'status_pembayaran', 'tanggal_verifikasi'],
  bukti_pembayaran: ['bukti_id', 'pembayaran_id', 'tanggal_upload', 'keterangan'],
  pengaduan: ['pengaduan_id', 'penghuni_id', 'admin_id', 'isi_pengaduan', 'tanggal_pengaduan', 'status_pengaduan'],
  pengajuan_keluar: ['pengajuan_id', 'booking_id', 'admin_id', 'tanggal_pengajuan', 'tanggal_keluar', 'alasan', 'status_verifikasi'],
};
const PK = {
  admin: 'admin_id', penghuni: 'penghuni_id', tipe_kamar: 'tipe_id', kamar: 'kode_kamar', fasilitas: 'fasilitas_id',
  booking: 'booking_id', metode_pembayaran: 'metode_id', pembayaran: 'pembayaran_id', bukti_pembayaran: 'bukti_id',
  pengaduan: 'pengaduan_id', pengajuan_keluar: 'pengajuan_id',
};
const URUT = {
  kamar: 'kode_kamar', fasilitas_kamar: 'kode_kamar, fasilitas_id', tipe_kamar: 'tipe_id', fasilitas: 'fasilitas_id',
  admin: 'admin_id', metode_pembayaran: 'metode_id',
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
  metode_pembayaran: 'TRUE',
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

/* ------------------------------- Handler ------------------------------- */

async function login(body) {
  if (body.peran === 'admin') {
    const r = await q(
      'SELECT admin_id, username FROM admin WHERE username = $1 AND password_hash IS NOT NULL AND password_hash = crypt($2, password_hash)',
      [String(body.username || ''), String(body.password || '')]
    );
    if (!r.length) tolak(401, 'Username atau password salah.');
    const user = r[0];
    return { token: buatToken({ peran: 'admin', id: user.admin_id }), peran: 'admin', user };
  }
  if (body.peran === 'penghuni') {
    // Laporan BAB 7.2: penghuni masuk dengan nama lengkap dan nomor kamar yang sedang disewa.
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
  if (PUBLIK.has(tabel) || sesi?.peran === 'admin') {
    if (tabel === 'admin' && sesi?.peran !== 'admin') tolak(401, 'Silakan masuk sebagai admin.');
    return q(`SELECT ${kolom} FROM ${tabel} ORDER BY ${urut}`);
  }
  if (sesi?.peran === 'penghuni' && LINGKUP_PENGHUNI[tabel]) {
    const w = LINGKUP_PENGHUNI[tabel];
    return q(`SELECT ${kolom} FROM ${tabel} WHERE ${w} ORDER BY ${urut}`, w === 'TRUE' ? [] : [sesi.id]);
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

async function simpanKamar(run, kode, body, baru) {
  const data = ambil(body, baru ? ['kode_kamar', 'tipe_id', 'status_kamar'] : ['tipe_id', 'status_kamar']);
  if (baru) await insert(run, 'kamar', data);
  else await ubah(run, 'kamar', kode, data);
  if (Array.isArray(body.fasilitas_id)) {
    const k = baru ? data.kode_kamar : kode;
    await run('DELETE FROM fasilitas_kamar WHERE kode_kamar = $1', [k]);
    for (const f of body.fasilitas_id) await run('INSERT INTO fasilitas_kamar (kode_kamar, fasilitas_id) VALUES ($1, $2)', [k, f]);
  }
  return { kode_kamar: baru ? data.kode_kamar : kode };
}

async function tambah(tabel, body, sesi) {
  if (!sesi) tolak(401, 'Silakan masuk terlebih dahulu.');
  if (sesi.peran === 'admin') {
    switch (tabel) {
      case 'penghuni': return insert(q, tabel, ambil(body, ['nama_penghuni', 'no_telepon', 'status_penghuni']));
      case 'tipe_kamar': return insert(q, tabel, ambil(body, ['nama_tipe', 'harga_sewa']));
      case 'fasilitas': return insert(q, tabel, ambil(body, ['nama_fasilitas', 'jenis_fasilitas']));
      case 'metode_pembayaran':
        return insert(q, tabel, ambil(body, ['nama_metode', 'jenis_metode', 'nomor_rekening', 'nama_pemilik', 'instruksi_pembayaran', 'status_aktif']));
      case 'kamar': return transaksi((run) => simpanKamar(run, null, body, true));
      case 'booking':
        return insert(q, tabel, { ...ambil(body, ['penghuni_id', 'kode_kamar', 'tanggal_mulai', 'tanggal_selesai', 'status_booking']), admin_id: sesi.id });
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
          const p = await insert(run, tabel, ambil(body, ['booking_id', 'metode_id', 'jumlah_bayar', 'tanggal_bayar']));
          if (body.file_bukti) {
            await insert(run, 'bukti_pembayaran', { pembayaran_id: p.pembayaran_id, file_bukti: fileValid(body.file_bukti), keterangan: body.keterangan ?? null });
          }
          return p;
        });
      case 'bukti_pembayaran':
        return transaksi(async (run) => {
          const r = await run(`SELECT 1 FROM pembayaran WHERE pembayaran_id = $1 AND booking_id IN (${BOOKING_SAYA.replace('$1', '$2')})`, [body.pembayaran_id, pid]);
          if (!r.length) tolak(403, 'Pembayaran tersebut bukan milik Anda.');
          return insert(run, tabel, { pembayaran_id: body.pembayaran_id, file_bukti: fileValid(body.file_bukti), keterangan: body.keterangan ?? null });
        });
    }
  }
  tolak(403, 'Anda tidak memiliki akses untuk menambah data ini.');
}

async function perbarui(tabel, id, body, sesi) {
  if (sesi?.peran !== 'admin') tolak(403, 'Hanya admin yang dapat mengubah data ini.');
  const aid = sesi.id;
  switch (tabel) {
    case 'penghuni': return ubah(q, tabel, id, ambil(body, ['nama_penghuni', 'no_telepon', 'status_penghuni']));
    case 'tipe_kamar': return ubah(q, tabel, id, ambil(body, ['nama_tipe', 'harga_sewa']));
    case 'fasilitas': return ubah(q, tabel, id, ambil(body, ['nama_fasilitas', 'jenis_fasilitas']));
    case 'metode_pembayaran':
      return ubah(q, tabel, id, ambil(body, ['nama_metode', 'jenis_metode', 'nomor_rekening', 'nama_pemilik', 'instruksi_pembayaran', 'status_aktif']));
    case 'kamar': return transaksi((run) => simpanKamar(run, id, body, false));
    case 'booking': return ubah(q, tabel, id, ambil(body, ['status_booking']));
    case 'pengaduan': return ubah(q, tabel, id, { status_pengaduan: body.status_pengaduan, admin_id: aid });
    case 'pembayaran':
      // Verifikasi manual: Terverifikasi atau Ditolak, dicatat admin dan waktu verifikasinya.
      return q(
        `UPDATE pembayaran SET status_pembayaran = $1, admin_id = $2, tanggal_verifikasi = CURRENT_TIMESTAMP
          WHERE pembayaran_id = $3 AND status_pembayaran = 'Menunggu Verifikasi' RETURNING pembayaran_id`,
        [body.status_pembayaran, aid, id]
      ).then((r) => r[0] || tolak(404, 'Pembayaran tidak ditemukan atau sudah diverifikasi.'));
    case 'pengajuan_keluar':
      return transaksi(async (run) => {
        const r = await run(
          `UPDATE pengajuan_keluar SET status_verifikasi = $1, admin_id = $2
            WHERE pengajuan_id = $3 AND status_verifikasi = 'Menunggu' RETURNING booking_id`,
          [body.status_verifikasi, aid, id]
        );
        if (!r.length) tolak(404, 'Pengajuan tidak ditemukan atau sudah diproses.');
        if (body.status_verifikasi === 'Disetujui') {
          // Booking selesai; penghuni menjadi Tidak Aktif bila tidak punya booking Dipesan/Aktif lain.
          const b = await run(`UPDATE booking SET status_booking = 'Selesai' WHERE booking_id = $1 RETURNING penghuni_id`, [r[0].booking_id]);
          await run(
            `UPDATE penghuni SET status_penghuni = 'Tidak Aktif' WHERE penghuni_id = $1
               AND NOT EXISTS (SELECT 1 FROM booking WHERE penghuni_id = $1 AND status_booking IN ${AKTIF})`,
            [b[0].penghuni_id]
          );
        }
        return { pengajuan_id: Number(id) };
      });
  }
  tolak(403, 'Data ini tidak dapat diubah.');
}

const ATURAN = {
  chk_tanggal_booking: 'Tanggal selesai harus setelah tanggal mulai.',
  pembayaran_jumlah_bayar_check: 'Jumlah bayar harus lebih dari 0.',
  tipe_kamar_harga_sewa_check: 'Harga sewa harus lebih dari 0.',
};

// Pesan ramah untuk pelanggaran aturan database.
function pesanDb(e) {
  switch (e.code) {
    case '23P01': return [409, 'Kamar atau penghuni sudah memiliki booking Dipesan/Aktif pada periode tersebut.'];
    case '23505': return [409, 'Data dengan nilai tersebut sudah ada.'];
    case '23503': return [409, 'Data rujukan tidak ditemukan atau masih dipakai data lain.'];
    case '23502': return [400, `Kolom ${e.column} wajib diisi.`];
    case '23514': return [400, ATURAN[e.constraint] || `Data tidak memenuhi aturan database (${e.constraint}).`];
    case '22P02': case '22007': case '22008': case '22001': case '22003': return [400, 'Format data tidak valid.'];
    default: return null;
  }
}

export async function handle({ method, path, body, req }) {
  const seg = path.split('/').filter(Boolean);
  const sesi = bacaToken(req);
  try {
    if (seg[0] === 'login' && method === 'POST') return [200, await login(body || {})];
    if (seg[0] === 'sesi' && method === 'GET') {
      if (!sesi) tolak(401, 'Sesi berakhir.');
      const user = sesi.peran === 'admin'
        ? (await q('SELECT admin_id, username FROM admin WHERE admin_id = $1', [sesi.id]))[0]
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

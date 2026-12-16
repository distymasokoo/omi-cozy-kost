// Lapisan akses data: semua data dibaca dan disimpan melalui REST API (/api)
// yang terhubung ke database PostgreSQL omi_cozy_kost.
//
// - Versi Vercel memakai /api di domain yang sama.
// - Versi GitHub Pages memakai VITE_API_URL (diatur di workflow deploy).

import { SCHEMA } from '../data/schema.js';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const KUNCI_SESI = 'omi-sesi';
const EVENT_DATA = 'omi:data-berubah';
const EVENT_SESI = 'omi:sesi-berubah';

/* ---------------------------- Sesi login ---------------------------- */

export function sesi() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_SESI)) || null;
  } catch {
    return null;
  }
}

function simpanSesi(s) {
  if (s) localStorage.setItem(KUNCI_SESI, JSON.stringify(s));
  else localStorage.removeItem(KUNCI_SESI);
  window.dispatchEvent(new Event(EVENT_SESI));
}

export function onSesiBerubah(fn) {
  window.addEventListener(EVENT_SESI, fn);
  return () => window.removeEventListener(EVENT_SESI, fn);
}

export function onDataBerubah(fn) {
  window.addEventListener(EVENT_DATA, fn);
  return () => window.removeEventListener(EVENT_DATA, fn);
}
const dataBerubah = () => window.dispatchEvent(new Event(EVENT_DATA));

/* ------------------------------ Request ------------------------------ */

async function request(method, path, body) {
  const s = sesi();
  let res;
  try {
    res = await fetch(`${API_BASE_URL}/${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(s?.token ? { Authorization: `Bearer ${s.token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && s && path !== 'login') simpanSesi(null);
  if (!res.ok) throw new Error(data.error || `Permintaan gagal (${res.status}).`);
  return data;
}

function cekTabel(tabel) {
  if (!SCHEMA[tabel]) throw new Error(`Tabel "${tabel}" tidak ada di database`);
}

/* ------------------------------ CRUD ------------------------------ */

/** SELECT * FROM <tabel> (dibatasi sesuai peran pengguna). */
export async function list(tabel) {
  cekTabel(tabel);
  return request('GET', tabel);
}

/** Ubah File dari input menjadi data URL agar tersimpan di kolom file_bukti (TEXT). */
function bacaFile(file) {
  if (!file || typeof file === 'string') return Promise.resolve(file || null);
  if (file.size > 3 * 1024 * 1024) return Promise.reject(new Error('Ukuran file bukti maksimal 3 MB.'));
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('File tidak dapat dibaca.'));
    r.readAsDataURL(file);
  });
}

async function siapkan(data) {
  if (data && 'file_bukti' in data) return { ...data, file_bukti: await bacaFile(data.file_bukti) };
  return data;
}

/** INSERT INTO <tabel> */
export async function create(tabel, data) {
  cekTabel(tabel);
  const hasil = await request('POST', tabel, await siapkan(data));
  dataBerubah();
  return hasil;
}

/** UPDATE <tabel> SET ... WHERE <pk> = id */
export async function update(tabel, id, data) {
  cekTabel(tabel);
  const hasil = await request('PATCH', `${tabel}/${encodeURIComponent(id)}`, data);
  dataBerubah();
  return hasil;
}

/** Ambil file bukti pembayaran; mengembalikan { url (blob), jenis (MIME) } untuk pratinjau. */
export async function bukaBukti(buktiId) {
  const { file_bukti } = await request('GET', `bukti_pembayaran/${buktiId}/file`);
  const blob = await (await fetch(file_bukti)).blob();
  return { url: URL.createObjectURL(blob), jenis: blob.type };
}

/* ------------------------------ Login ------------------------------ */

/** Admin: username + password. Penghuni: nama lengkap + nomor kamar booking Dipesan/Aktif. */
export async function login(peran, kredensial) {
  const hasil = await request('POST', 'login', { peran, ...kredensial });
  simpanSesi(hasil);
  return hasil;
}

export function logout() {
  simpanSesi(null);
}

/** Perbarui data pengguna yang sedang masuk dari database. */
export async function segarkanSesi() {
  const s = sesi();
  if (!s) return null;
  const hasil = await request('GET', 'sesi');
  simpanSesi({ ...s, user: hasil.user });
  return hasil;
}

/* ---------- Query gabungan (gabungan kamar, tipe, dan fasilitas) ---------- */

/** Informasi kamar beserta tipe, harga, dan fasilitasnya. */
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

/** Ringkasan dashboard admin dari view vw_dashboard_kost. */
export function ringkasan() {
  return request('GET', 'ringkasan');
}

/** Nomor WhatsApp admin (admin.no_telepon) untuk tombol Order; null bila belum diisi. */
let kontakCache;
export function whatsappAdmin() {
  kontakCache ??= request('GET', 'kontak')
    .then((r) => r.whatsapp || null)
    .catch(() => {
      kontakCache = undefined;
      return null;
    });
  return kontakCache;
}

export async function fasilitasUmum() {
  return (await list('fasilitas')).filter((f) => f.jenis_fasilitas === 'Umum');
}

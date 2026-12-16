import { FASILITAS } from '../data/referensi.js';

export function rupiah(n) {
  if (n === null || n === undefined || n === '') return '—';
  return 'Rp' + Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

export function tanggal(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function waktu(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

/** Label Indonesia untuk fasilitas (fallback ke nama_fasilitas dari database). */
export function labelFasilitas(f) {
  if (!f) return '';
  if (f.label) return f.label;
  const ref = FASILITAS.find((x) => x.nama_fasilitas === f.nama_fasilitas);
  return ref?.label ?? f.nama_fasilitas;
}

export function hariIni() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

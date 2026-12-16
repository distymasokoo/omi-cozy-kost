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

/** Nama fasilitas untuk tampilan (nama_fasilitas di database sudah berbahasa Indonesia). */
export function labelFasilitas(f) {
  return f?.nama_fasilitas ?? '';
}

export function hariIni() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

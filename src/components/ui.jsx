import { useEffect, useRef } from 'react';
import { Info, Inbox, X, CircleAlert, CircleCheck } from 'lucide-react';

/* ---------- Badge status ---------- */
const NADA = {
  // gelap = kondisi final/positif, sedang = proses, garis = menunggu, pudar = nonaktif/ditolak
  Tersedia: 'solid', Aktif: 'solid', Terverifikasi: 'solid', Selesai: 'solid', Disetujui: 'solid', Lunas: 'solid', true: 'solid',
  Dipesan: 'mid', Diproses: 'mid', Terisi: 'mid', Terlambat: 'mid',
  Menunggu: 'outline', 'Menunggu Verifikasi': 'outline', 'Belum Dibayar': 'outline',
  'Tidak Aktif': 'muted', Ditolak: 'muted', Dibatalkan: 'muted', false: 'muted',
};

export function StatusBadge({ value, kosong = 'Menunggu data' }) {
  if (value === null || value === undefined || value === '') {
    return <span className="badge badge-empty">{kosong}</span>;
  }
  const teks = value === true ? 'Aktif' : value === false ? 'Nonaktif' : value;
  return <span className={`badge badge-${NADA[String(value)] || 'outline'}`}>{teks}</span>;
}

/* ---------- Empty state ---------- */
export function EmptyState({ title = 'Belum ada data.', children, icon: Icon = Inbox, compact = false }) {
  return (
    <div className={`empty ${compact ? 'empty-compact' : ''}`} role="status">
      <Icon size={compact ? 20 : 28} strokeWidth={1.5} aria-hidden="true" />
      <p className="empty-title">{title}</p>
      {children && <p className="empty-desc">{children}</p>}
    </div>
  );
}

/* ---------- Notice / keterangan ---------- */
export function Notice({ tone = 'info', children, title }) {
  const Icon = tone === 'success' ? CircleCheck : tone === 'warning' ? CircleAlert : Info;
  return (
    <div className={`notice notice-${tone}`} role={tone === 'warning' ? 'alert' : 'note'}>
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      <div>
        {title && <strong className="notice-title">{title}</strong>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function IntegrasiNotice({ children }) {
  return (
    <Notice title="Menunggu integrasi database">
      {children || 'Data pada halaman ini akan ditampilkan setelah website terhubung ke database SQL.'}
    </Notice>
  );
}

/* ---------- Modal ---------- */
export function Modal({ open, onClose, title, children, width = 640 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth: width }} tabIndex={-1} ref={ref}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Header halaman ---------- */
export function PageHeader({ title, description, actions, eyebrow }) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

/* ---------- Kartu statistik ---------- */
export function StatCard({ label, value, note, icon: Icon }) {
  const kosong = value === null || value === undefined;
  return (
    <div className="card stat">
      <div className="stat-head">
        <span className="stat-label">{label}</span>
        {Icon && <Icon size={18} strokeWidth={1.75} aria-hidden="true" />}
      </div>
      <div className={`stat-value ${kosong ? 'stat-empty' : ''}`}>{kosong ? '—' : value}</div>
      <p className="stat-note">{kosong ? 'Data belum tersedia.' : note}</p>
    </div>
  );
}

/* ---------- Daftar detail (label : nilai) ---------- */
export function DetailList({ items }) {
  return (
    <dl className="detail-list">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-head">
          {title && <h2 className="card-title">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

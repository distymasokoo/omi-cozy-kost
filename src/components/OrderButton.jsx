import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { KONTAK } from '../config.js';
import { Modal, Notice } from './ui.jsx';

export function waLink(pesan) {
  if (!KONTAK.whatsappAdmin) return null;
  return `https://wa.me/${KONTAK.whatsappAdmin}?text=${encodeURIComponent(pesan)}`;
}

export function pesanOrder(kamar) {
  if (!kamar) return 'Halo Admin OMI Cozy Kost, saya ingin menanyakan informasi kamar.';
  return `Halo Admin OMI Cozy Kost, saya tertarik dengan kamar ${kamar.kode_kamar} (${kamar.nama_tipe}).`;
}

/**
 * Tombol Order sesuai laporan: mengarahkan calon penghuni ke WhatsApp admin.
 * Jika nomor WhatsApp admin belum diisi di config.js, tombol menampilkan keterangan.
 */
export default function OrderButton({ kamar, pesan, label = 'Order', className = 'btn btn-primary', full = false }) {
  const [open, setOpen] = useState(false);
  const teks = pesan || pesanOrder(kamar);
  const href = waLink(teks);
  const cls = `${className} ${full ? 'btn-block' : ''}`;

  if (href) {
    return (
      <a className={cls} href={href} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={16} /> {label}
      </a>
    );
  }
  return (
    <>
      <button type="button" className={cls} onClick={() => setOpen(true)}>
        <MessageCircle size={16} /> {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Order melalui WhatsApp Admin" width={520}>
        <Notice tone="warning" title="Nomor WhatsApp admin belum tersedia">
          Tombol Order akan langsung membuka WhatsApp admin setelah nomor WhatsApp resmi ditambahkan ke konfigurasi website.
        </Notice>
        <p className="muted mt-2">Pesan yang akan dikirim ke admin:</p>
        <blockquote className="quote">{teks}</blockquote>
        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Tutup</button>
        </div>
      </Modal>
    </>
  );
}

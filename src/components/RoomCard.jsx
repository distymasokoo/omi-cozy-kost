import { Link } from 'react-router-dom';
import { ImageOff, BedDouble } from 'lucide-react';
import { StatusBadge } from './ui.jsx';
import OrderButton from './OrderButton.jsx';
import { rupiah, labelFasilitas } from '../utils/format.js';

export function PhotoPlaceholder({ tall = false }) {
  return (
    <div className={`photo-placeholder ${tall ? 'photo-tall' : ''}`}>
      <ImageOff size={24} strokeWidth={1.5} aria-hidden="true" />
      <span>Foto kamar belum tersedia</span>
    </div>
  );
}

/** Kartu kamar (kode, tipe, harga, fasilitas, status, detail & order). */
export default function RoomCard({ kamar }) {
  const tampil = kamar.fasilitas.slice(0, 4);
  const sisa = kamar.fasilitas.length - tampil.length;
  return (
    <article className="room-card">
      <Link to={`/kamar/${kamar.kode_kamar}`} className="room-media" aria-label={`Detail kamar ${kamar.kode_kamar}`}>
        <PhotoPlaceholder />
        <span className="room-tag">{kamar.nama_tipe}</span>
      </Link>
      <div className="room-body">
        <div className="room-meta">
          <span className="room-type"><BedDouble size={15} aria-hidden="true" /> Kamar {kamar.nama_tipe}</span>
          <StatusBadge value={kamar.status_kamar} />
        </div>
        <h3 className="room-title">
          <Link to={`/kamar/${kamar.kode_kamar}`}>Kamar {kamar.kode_kamar}</Link>
        </h3>
        <ul className="chips" aria-label="Fasilitas kamar">
          {tampil.map((f) => (
            <li key={f.fasilitas_id} className="chip">{labelFasilitas(f)}</li>
          ))}
          {sisa > 0 && <li className="chip chip-more">+{sisa} lainnya</li>}
        </ul>
        <p className="room-price">
          {rupiah(kamar.harga_sewa)} <span>/bulan</span>
        </p>
        <div className="room-actions">
          <Link to={`/kamar/${kamar.kode_kamar}`} className="btn btn-outline">Detail</Link>
          <OrderButton kamar={kamar} />
        </div>
      </div>
    </article>
  );
}

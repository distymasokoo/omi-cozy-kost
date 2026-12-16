import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Check, ClipboardList } from 'lucide-react';
import { PhotoPlaceholder } from '../../components/RoomCard.jsx';
import OrderButton from '../../components/OrderButton.jsx';
import MapEmbed from '../../components/MapEmbed.jsx';
import { EmptyState, StatusBadge, DetailList } from '../../components/ui.jsx';
import { useData } from '../../services/useData.js';
import { kamarLengkap, fasilitasUmum } from '../../services/api.js';
import { rupiah, labelFasilitas } from '../../utils/format.js';

export default function DetailKamar() {
  const { kode } = useParams();
  const { data: semua, loading } = useData(kamarLengkap);
  const { data: umum } = useData(fasilitasUmum);
  const k = (semua || []).find((x) => x.kode_kamar === kode);

  if (loading) return <div className="container section"><p className="muted">Memuat…</p></div>;
  if (!k) {
    return (
      <div className="container section">
        <EmptyState title={`Kamar ${kode} tidak ditemukan.`}>
          <Link to="/kamar" className="link">Kembali ke daftar kamar</Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container section">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Beranda</Link> <ChevronRight size={14} aria-hidden="true" />
        <Link to="/kamar">Kamar</Link> <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">Kamar {k.kode_kamar}</span>
      </nav>

      <div className="detail-grid">
        <div className="stack">
          <PhotoPlaceholder tall />
          <div className="card">
            <h2 className="card-title">Fasilitas kamar</h2>
            {k.fasilitas.length ? (
              <ul className="list-check list-cols">
                {k.fasilitas.map((f) => (
                  <li key={f.fasilitas_id}><Check size={16} aria-hidden="true" /> {labelFasilitas(f)}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">Fasilitas kamar ini belum dicatat oleh admin.</p>
            )}
          </div>
          <div className="card">
            <h2 className="card-title">Fasilitas umum</h2>
            <ul className="list-check list-cols">
              {(umum || []).map((f) => (
                <li key={f.fasilitas_id}><Check size={16} aria-hidden="true" /> {labelFasilitas(f)}</li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="stack">
          <div className="card detail-summary">
            <p className="eyebrow">Kamar {k.nama_tipe}</p>
            <h1 className="detail-title">Kamar {k.kode_kamar}</h1>
            <p className="room-price room-price-lg">{rupiah(k.harga_sewa)} <span>/bulan</span></p>
            <DetailList
              items={[
                ['Kode kamar', k.kode_kamar],
                ['Tipe kamar', k.nama_tipe],
                ['Harga sewa', `${rupiah(k.harga_sewa)} / bulan`],
                ['Status ketersediaan', <StatusBadge key="s" value={k.status_kamar} />],
              ]}
            />
            <div className="stack-sm">
              <OrderButton kamar={k} full />
              <Link to={`/pemesanan?kamar=${k.kode_kamar}`} className="btn btn-outline btn-block">
                <ClipboardList size={16} /> Ke Halaman Pemesanan
              </Link>
            </div>
          </div>
          <MapEmbed height={240} />
        </aside>
      </div>
    </div>
  );
}

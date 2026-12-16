import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import RoomCard from '../../components/RoomCard.jsx';
import MapEmbed from '../../components/MapEmbed.jsx';
import DenahKos from '../../components/DenahKos.jsx';
import { EmptyState } from '../../components/ui.jsx';
import { useData } from '../../services/useData.js';
import { kamarLengkap, list } from '../../services/api.js';
import { STATUS } from '../../data/schema.js';

export default function Kamar() {
  const [params, setParams] = useSearchParams();
  const { data: kamarData, loading } = useData(kamarLengkap);
  const { data: tipeData } = useData(() => list('tipe_kamar'));
  const kamar = kamarData || [];
  const tipe = tipeData || [];

  const q = params.get('q') || '';
  const fTipe = params.get('tipe') || '';
  const fStatus = params.get('status') || '';
  const urut = params.get('urut') || 'kode';

  const setParam = (k, v) => {
    const p = new URLSearchParams(params);
    v ? p.set(k, v) : p.delete(k);
    setParams(p, { replace: true });
  };

  const hasil = useMemo(() => {
    const r = kamar.filter(
      (k) =>
        (!q || k.kode_kamar.includes(q.trim())) &&
        (!fTipe || k.nama_tipe === fTipe) &&
        (!fStatus || k.status_kamar === fStatus)
    );
    return [...r].sort((a, b) =>
      urut === 'harga-asc' ? a.harga_sewa - b.harga_sewa || a.kode_kamar.localeCompare(b.kode_kamar)
      : urut === 'harga-desc' ? b.harga_sewa - a.harga_sewa || a.kode_kamar.localeCompare(b.kode_kamar)
      : a.kode_kamar.localeCompare(b.kode_kamar)
    );
  }, [kamar, q, fTipe, fStatus, urut]);

  const statusBelumAda = fStatus && kamar.every((k) => k.status_kamar === null);

  return (
    <>
      <section className="hero hero-slim">
        <div className="container">
          <h1 className="page-title">Daftar Kamar</h1>
          <p className="muted">Kamar Standard dan Deluxe di OMI Cozy Kost.</p>
          <div className="filterbar" role="search" aria-label="Filter kamar">
            <label className="search">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only">Cari kode kamar</span>
              <input type="search" inputMode="numeric" value={q} onChange={(e) => setParam('q', e.target.value)} placeholder="Cari kode kamar" />
            </label>
            <label>
              <span className="sr-only">Tipe kamar</span>
              <select className="input" value={fTipe} onChange={(e) => setParam('tipe', e.target.value)}>
                <option value="">Semua tipe</option>
                {tipe.map((t) => <option key={t.tipe_id} value={t.nama_tipe}>{t.nama_tipe}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Status ketersediaan</span>
              <select className="input" value={fStatus} onChange={(e) => setParam('status', e.target.value)}>
                <option value="">Semua status</option>
                {STATUS.kamar.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Urutkan</span>
              <select className="input" value={urut} onChange={(e) => setParam('urut', e.target.value === 'kode' ? '' : e.target.value)}>
                <option value="kode">Urut kode kamar</option>
                <option value="harga-asc">Harga terendah</option>
                <option value="harga-desc">Harga tertinggi</option>
              </select>
            </label>
            {(q || fTipe || fStatus || params.get('urut')) && (
              <button type="button" className="btn btn-ghost" onClick={() => setParams({}, { replace: true })}>
                <SlidersHorizontal size={16} /> Reset
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container split">
          <div className="split-main">
            <p className="result-count" aria-live="polite">
              {loading ? 'Memuat…' : `${hasil.length} kamar ditampilkan`}
            </p>
            {hasil.length ? (
              <div className="room-grid">
                {hasil.map((k) => <RoomCard key={k.kode_kamar} kamar={k} />)}
              </div>
            ) : statusBelumAda ? (
              <EmptyState title="Data status kamar belum tersedia.">
                Status ketersediaan kamar akan ditampilkan setelah website terhubung ke database.
              </EmptyState>
            ) : (
              !loading && <EmptyState title="Tidak ada kamar yang cocok.">Ubah kata kunci atau filter pencarian.</EmptyState>
            )}
          </div>
          <aside className="split-side">
            <div className="sticky stack">
              <MapEmbed height={300} />
              <div className="card">
                <h2 className="card-title">Peta kode kamar</h2>
                <DenahKos kamar={kamar} compact />
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

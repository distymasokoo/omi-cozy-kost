import { Link } from 'react-router-dom';
import { LayoutGrid, Info } from 'lucide-react';
import { EmptyState, StatusBadge } from './ui.jsx';
import { STATUS } from '../data/schema.js';

/**
 * Visualisasi tata letak kos.
 *
 * Laporan belum memuat denah bangunan (posisi kamar, ruangan, lantai).
 * Karena itu komponen ini:
 *  1. Menyediakan slot denah bangunan (prop `denah`) yang kosong sampai
 *     informasi denah sebenarnya tersedia, dan
 *  2. Menampilkan peta kode kamar: seluruh 13 kamar dari laporan dikelompokkan
 *     menurut awalan kode kamar, bukan menurut posisi fisik.
 *
 * Format `denah` yang disiapkan untuk diisi nanti:
 *   {
 *     area: [{ nama: string, kolom: number, baris: number, lebar: number, tinggi: number,
 *              kode_kamar?: string }],
 *     kolom: number, baris: number   // ukuran grid
 *   }
 */
export default function DenahKos({ kamar = [], denah = null, compact = false }) {
  const grup = kamar.reduce((acc, k) => {
    const key = k.kode_kamar.charAt(0);
    (acc[key] ||= []).push(k);
    return acc;
  }, {});

  return (
    <div className={`denah ${compact ? 'denah-compact' : ''}`}>
      {!compact && (
        <div className="denah-panel">
          <h3 className="denah-heading">Denah bangunan</h3>
          {denah ? (
            <div
              className="denah-grid"
              style={{ gridTemplateColumns: `repeat(${denah.kolom}, 1fr)`, gridTemplateRows: `repeat(${denah.baris}, minmax(56px, auto))` }}
            >
              {denah.area.map((a, i) => (
                <div
                  key={i}
                  className={`denah-area ${a.kode_kamar ? 'denah-room' : ''}`}
                  style={{ gridColumn: `${a.kolom} / span ${a.lebar}`, gridRow: `${a.baris} / span ${a.tinggi}` }}
                >
                  {a.kode_kamar || a.nama}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={LayoutGrid} title="Denah bangunan belum tersedia.">
              Posisi kamar dan susunan ruangan akan ditampilkan setelah denah resmi OMI Cozy Kost tersedia.
            </EmptyState>
          )}
        </div>
      )}

      <div className="denah-panel">
        <h3 className="denah-heading">Peta kode kamar</h3>
        <p className="denah-note">
          <Info size={14} aria-hidden="true" /> Dikelompokkan menurut awalan kode kamar, bukan posisi fisik di bangunan.
        </p>
        {kamar.length === 0 ? (
          <EmptyState compact title="Belum ada data kamar." />
        ) : (
          Object.keys(grup)
            .sort()
            .map((g) => (
              <div className="denah-row" key={g}>
                <span className="denah-row-label">Kode {g}xx</span>
                <div className="denah-tiles">
                  {grup[g].map((k) => (
                    <Link key={k.kode_kamar} to={`/kamar/${k.kode_kamar}`} className={`denah-tile tipe-${k.tipe_id}`} title={`Kamar ${k.kode_kamar} · ${k.nama_tipe}`}>
                      <strong>{k.kode_kamar}</strong>
                      <span>{k.nama_tipe}</span>
                      {!compact && <StatusBadge value={k.status_kamar} kosong="Status —" />}
                    </Link>
                  ))}
                </div>
              </div>
            ))
        )}
        <div className="denah-legend">
          <span><i className="swatch tipe-1" /> Standard</span>
          <span><i className="swatch tipe-2" /> Deluxe</span>
          {!compact && <span className="muted">Status kamar: {STATUS.kamar.join(' · ')} (menunggu data)</span>}
        </div>
      </div>
    </div>
  );
}

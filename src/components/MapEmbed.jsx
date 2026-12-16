import { ExternalLink, MapPin } from 'lucide-react';
import { BISNIS, LOKASI } from '../config.js';

/** Google Maps resmi OMI Cozy Kost + alamat + tombol "Lihat di Google Maps". */
export default function MapEmbed({ height = 360, showAddress = true, className = '' }) {
  return (
    <div className={`map-card ${className}`}>
      <div className="map-frame" style={{ height }}>
        <iframe
          title="Lokasi OMI Cozy Kost di Google Maps"
          src={LOKASI.embedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
      {showAddress && (
        <div className="map-info">
          <p className="map-address">
            <MapPin size={18} aria-hidden="true" />
            <span>{BISNIS.alamat}</span>
          </p>
          <a className="btn btn-primary" href={LOKASI.linkResmi} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} /> Lihat di Google Maps
          </a>
        </div>
      )}
    </div>
  );
}

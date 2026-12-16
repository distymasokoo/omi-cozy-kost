import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import Logo from './Logo.jsx';
import { BISNIS, LOKASI } from '../config.js';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo />
          <p className="footer-text">
            Penyewaan kamar kos dengan dua tipe kamar, Standard dan Deluxe, dengan total 10 kamar.
          </p>
        </div>
        <div>
          <h3>Halaman</h3>
          <ul>
            <li><Link to="/kamar">Daftar Kamar</Link></li>
            <li><Link to="/pemesanan">Pemesanan</Link></li>
            <li><Link to="/masuk">Masuk Penghuni / Admin</Link></li>
          </ul>
        </div>
        <div>
          <h3>Alamat</h3>
          <p className="footer-text footer-address">
            <MapPin size={16} aria-hidden="true" />
            <span>{BISNIS.alamat}</span>
          </p>
          <a href={LOKASI.linkResmi} target="_blank" rel="noopener noreferrer" className="link">
            Lihat di Google Maps
          </a>
        </div>
      </div>
      <div className="container footer-bottom">Â© {new Date().getFullYear()} {BISNIS.nama}</div>
    </footer>
  );
}

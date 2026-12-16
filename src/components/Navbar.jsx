import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, LogIn } from 'lucide-react';
import Logo from './Logo.jsx';

const LINKS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/kamar', label: 'Kamar' },
  { to: '/#fasilitas', label: 'Fasilitas', hash: true },
  { to: '/#denah', label: 'Denah', hash: true },
  { to: '/#lokasi', label: 'Lokasi', hash: true },
  { to: '/pemesanan', label: 'Pemesanan' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname, loc.hash]);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand" aria-label="OMI Cozy Kost — Beranda">
          <Logo />
        </Link>

        <nav className={`navbar-links ${open ? 'is-open' : ''}`} aria-label="Navigasi utama">
          {LINKS.map((l) =>
            l.hash ? (
              <Link key={l.to} to={l.to} className={loc.pathname === '/' && loc.hash === l.to.slice(1) ? 'active' : ''}>
                {l.label}
              </Link>
            ) : (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive && !(l.end && loc.hash) ? 'active' : '')}>
                {l.label}
              </NavLink>
            )
          )}
          <Link to="/masuk" className="btn btn-primary navbar-login-mobile">
            <LogIn size={16} /> Masuk
          </Link>
        </nav>

        <div className="navbar-right">
          <Link to="/masuk" className="btn btn-outline navbar-login">
            <LogIn size={16} /> Masuk
          </Link>
          <button type="button" className="icon-btn navbar-toggle" onClick={() => setOpen((v) => !v)} aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>
  );
}

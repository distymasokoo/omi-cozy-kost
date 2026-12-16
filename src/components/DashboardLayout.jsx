import { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, ArrowLeft } from 'lucide-react';
import Logo from './Logo.jsx';

/** Layout dashboard (admin & penghuni) dengan sidebar responsif. */
export default function DashboardLayout({ peran, menu }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);

  return (
    <div className="dash">
      <aside className={`dash-side ${open ? 'is-open' : ''}`} aria-label={`Menu ${peran}`}>
        <div className="dash-brand">
          <Link to="/" aria-label="Kembali ke beranda"><Logo /></Link>
        </div>
        <p className="dash-role">{peran}</p>
        <nav className="dash-nav">
          {menu.map((m) => (
            <NavLink key={m.to} to={m.to} end={m.end}>
              <m.icon size={18} strokeWidth={1.75} aria-hidden="true" />
              {m.label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="dash-back">
          <ArrowLeft size={16} /> Ke website
        </Link>
      </aside>
      {open && <div className="dash-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}

      <div className="dash-main">
        <header className="dash-top">
          <button type="button" className="icon-btn dash-toggle" onClick={() => setOpen((v) => !v)} aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
          <span className="dash-top-title">Dashboard {peran}</span>
          <span className="dash-top-user">Belum masuk</span>
        </header>
        <main className="dash-content" id="konten">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

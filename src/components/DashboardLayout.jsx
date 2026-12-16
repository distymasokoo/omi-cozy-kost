import { useState, useEffect } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowLeft, LogOut } from 'lucide-react';
import Logo from './Logo.jsx';
import { useSesi } from '../services/useData.js';
import { logout, segarkanSesi } from '../services/api.js';

/** Layout dashboard (admin & penghuni) dengan sidebar responsif. Hanya untuk pengguna yang sudah masuk. */
export default function DashboardLayout({ peran, menu }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  const sesi = useSesi();
  const kode = peran.toLowerCase();
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    if (sesi?.peran === kode) segarkanSesi().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (sesi?.peran !== kode) return <Navigate to="/masuk" replace state={{ peran: kode, dari: loc.pathname }} />;

  const nama = sesi.user?.username || sesi.user?.nama_penghuni;
  const keluar = () => {
    logout();
    nav('/masuk', { replace: true });
  };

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
        <button type="button" className="dash-back" onClick={keluar}>
          <LogOut size={16} /> Keluar
        </button>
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
          <span className="dash-top-user">{nama}</span>
        </header>
        <main className="dash-content" id="konten">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Outlet, useLocation, Link } from 'react-router-dom';
import { LayoutDashboard, BedDouble, Users, CalendarCheck, Wallet, CreditCard, MessageSquareWarning, LogOut, Home, Receipt } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import DashboardLayout from './components/DashboardLayout.jsx';
import { EmptyState } from './components/ui.jsx';
import Beranda from './pages/publik/Beranda.jsx';
import Kamar from './pages/publik/Kamar.jsx';
import DetailKamar from './pages/publik/DetailKamar.jsx';
import Pemesanan from './pages/publik/Pemesanan.jsx';
import Masuk from './pages/publik/Masuk.jsx';
import { InfoSewa, PembayaranPenghuni, PengaduanPenghuni, PengajuanKeluarPenghuni } from './pages/penghuni/PortalPenghuni.jsx';
import {
  RingkasanAdmin, KamarAdmin, PenghuniAdmin, BookingAdmin, TagihanAdmin, PembayaranAdmin, MetodeAdmin, PengaduanAdmin, PengajuanKeluarAdmin,
} from './pages/admin/DashboardAdmin.jsx';

const MENU_ADMIN = [
  { to: '/admin', label: 'Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/admin/kamar', label: 'Kamar', icon: BedDouble },
  { to: '/admin/penghuni', label: 'Penghuni', icon: Users },
  { to: '/admin/booking', label: 'Booking', icon: CalendarCheck },
  { to: '/admin/tagihan', label: 'Tagihan', icon: Receipt },
  { to: '/admin/pembayaran', label: 'Pembayaran', icon: Wallet },
  { to: '/admin/metode-pembayaran', label: 'Metode Pembayaran', icon: CreditCard },
  { to: '/admin/pengaduan', label: 'Pengaduan', icon: MessageSquareWarning },
  { to: '/admin/pengajuan-keluar', label: 'Pengajuan Keluar', icon: LogOut },
];

const MENU_PENGHUNI = [
  { to: '/penghuni', label: 'Informasi Sewa', icon: Home, end: true },
  { to: '/penghuni/pembayaran', label: 'Tagihan & Pembayaran', icon: Wallet },
  { to: '/penghuni/pengaduan', label: 'Pengaduan', icon: MessageSquareWarning },
  { to: '/penghuni/pengajuan-keluar', label: 'Pengajuan Keluar', icon: LogOut },
];

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function PublicLayout() {
  return (
    <>
      <a href="#konten" className="skip-link">Lewati ke konten</a>
      <Navbar />
      <main id="konten">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

function NotFound() {
  return (
    <div className="container section">
      <EmptyState title="Halaman tidak ditemukan.">
        <Link to="/" className="link">Kembali ke beranda</Link>
      </EmptyState>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <ScrollManager />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Beranda />} />
          <Route path="kamar" element={<Kamar />} />
          <Route path="kamar/:kode" element={<DetailKamar />} />
          <Route path="pemesanan" element={<Pemesanan />} />
          <Route path="masuk" element={<Masuk />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="penghuni" element={<DashboardLayout peran="Penghuni" menu={MENU_PENGHUNI} />}>
          <Route index element={<InfoSewa />} />
          <Route path="pembayaran" element={<PembayaranPenghuni />} />
          <Route path="pengaduan" element={<PengaduanPenghuni />} />
          <Route path="pengajuan-keluar" element={<PengajuanKeluarPenghuni />} />
        </Route>
        <Route path="admin" element={<DashboardLayout peran="Admin" menu={MENU_ADMIN} />}>
          <Route index element={<RingkasanAdmin />} />
          <Route path="kamar" element={<KamarAdmin />} />
          <Route path="penghuni" element={<PenghuniAdmin />} />
          <Route path="booking" element={<BookingAdmin />} />
          <Route path="tagihan" element={<TagihanAdmin />} />
          <Route path="pembayaran" element={<PembayaranAdmin />} />
          <Route path="metode-pembayaran" element={<MetodeAdmin />} />
          <Route path="pengaduan" element={<PengaduanAdmin />} />
          <Route path="pengajuan-keluar" element={<PengajuanKeluarAdmin />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

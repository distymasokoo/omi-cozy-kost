import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BedDouble, Building2, Check, Minus, Search, Wallet, MessageCircle, Handshake, ClipboardList, UserRound, MapPin } from 'lucide-react';
import Logo from '../../components/Logo.jsx';
import MapEmbed from '../../components/MapEmbed.jsx';
import DenahKos from '../../components/DenahKos.jsx';
import OrderButton from '../../components/OrderButton.jsx';
import { PhotoPlaceholder } from '../../components/RoomCard.jsx';
import { useData } from '../../services/useData.js';
import { kamarLengkap, list } from '../../services/api.js';
import { STATUS } from '../../data/schema.js';
import { rupiah, labelFasilitas } from '../../utils/format.js';
import { BISNIS } from '../../config.js';

export function SearchBar({ initialTipe = '', initialStatus = '', tipe = [] }) {
  const nav = useNavigate();
  const [t, setT] = useState(initialTipe);
  const [s, setS] = useState(initialStatus);
  const go = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (t) p.set('tipe', t);
    if (s) p.set('status', s);
    nav(`/kamar${p.toString() ? `?${p}` : ''}`);
  };
  return (
    <form className="searchbar" onSubmit={go} role="search" aria-label="Cari kamar">
      <div className="searchbar-item">
        <MapPin size={20} aria-hidden="true" />
        <div>
          <span className="searchbar-label">Lokasi</span>
          <span className="searchbar-value">Griya Puri Sengkaling, Malang</span>
        </div>
      </div>
      <label className="searchbar-item">
        <BedDouble size={20} aria-hidden="true" />
        <div>
          <span className="searchbar-label">Tipe kamar</span>
          <select value={t} onChange={(e) => setT(e.target.value)} aria-label="Tipe kamar">
            <option value="">Semua tipe</option>
            {tipe.map((x) => (
              <option key={x.tipe_id} value={x.nama_tipe}>{x.nama_tipe}</option>
            ))}
          </select>
        </div>
      </label>
      <label className="searchbar-item">
        <Building2 size={20} aria-hidden="true" />
        <div>
          <span className="searchbar-label">Status ketersediaan</span>
          <select value={s} onChange={(e) => setS(e.target.value)} aria-label="Status ketersediaan">
            <option value="">Semua status</option>
            {STATUS.kamar.map((x) => (
              <option key={x} value={x}>{x}</option>
            ))}
          </select>
        </div>
      </label>
      <button type="submit" className="btn btn-primary searchbar-btn">
        <Search size={18} /> Cari Kamar
      </button>
    </form>
  );
}

const ALUR = [
  { icon: Search, title: 'Lihat informasi kamar', text: 'Calon penghuni melihat informasi kost, tipe kamar, harga, fasilitas, dan status ketersediaan kamar melalui website.' },
  { icon: MessageCircle, title: 'Tekan tombol Order', text: 'Tombol Order mengarahkan calon penghuni ke WhatsApp admin untuk berkomunikasi.' },
  { icon: Handshake, title: 'Kesepakatan booking', text: 'Calon penghuni dan admin menyepakati booking melalui WhatsApp.' },
  { icon: ClipboardList, title: 'Admin mencatat data', text: 'Admin memasukkan data penghuni dan informasi booking ke dalam sistem.' },
  { icon: UserRound, title: 'Akses penghuni', text: 'Penghuni masuk untuk melihat informasi sewa, status dan riwayat pembayaran, mengunggah bukti pembayaran, menyampaikan pengaduan, serta mengajukan keluar.' },
];

export default function Beranda() {
  const { data: kamar = [] } = useData(kamarLengkap);
  const { data: tipe = [] } = useData(() => list('tipe_kamar'));
  const { data: fasilitas = [] } = useData(() => list('fasilitas'));

  const rooms = kamar || [];
  const tipeList = tipe || [];
  const fasKamar = (fasilitas || []).filter((f) => f.jenis_fasilitas === 'Kamar');
  const fasUmum = (fasilitas || []).filter((f) => f.jenis_fasilitas === 'Umum');
  const perTipe = tipeList.map((t) => {
    const ks = rooms.filter((k) => k.tipe_id === t.tipe_id);
    // Fasilitas yang dimiliki semua kamar bertipe ini (kamar yang fasilitasnya belum dicatat diabaikan);
    // fasilitas khusus per kamar ditampilkan di halaman detail kamar.
    const tercatat = ks.filter((k) => k.fasilitas.length);
    const sama = tercatat.length
      ? tercatat[0].fasilitas.filter((f) => tercatat.every((k) => k.fasilitas.some((x) => x.fasilitas_id === f.fasilitas_id)))
      : [];
    return { ...t, jumlah: ks.length, kode: ks.map((k) => k.kode_kamar), fasilitas: sama };
  });
  const hargaMin = tipeList.length ? Math.min(...tipeList.map((t) => t.harga_sewa)) : null;

  return (
    <>
      {/* ---------- Hero + pencarian ---------- */}
      <section className="hero">
        <div className="container">
          <div className="hero-grid">
            <div>
              <p className="eyebrow">Kos Putri Malang</p>
              <h1 className="hero-title">{BISNIS.nama}</h1>
              <p className="hero-text">
                Penyewaan kamar kos di Griya Puri Sengkaling, Mulyoagung, Dau. Tersedia dua tipe kamar, Standard dan Deluxe,
                dengan total {rooms.length} kamar.
              </p>
            </div>
            <div className="hero-logo">
              <Logo variant="full" />
            </div>
          </div>
          <SearchBar tipe={tipeList} />
        </div>
      </section>

      {/* ---------- Daftar tipe kamar + peta (komposisi list & map) ---------- */}
      <section className="section">
        <div className="container split">
          <div className="split-main">
            <div className="facts">
              <div className="fact"><span className="fact-value">{tipeList.length}</span><span className="fact-label">Tipe kamar</span></div>
              <div className="fact"><span className="fact-value">{rooms.length}</span><span className="fact-label">Total kamar</span></div>
              <div className="fact"><span className="fact-value">{rupiah(hargaMin)}</span><span className="fact-label">Harga mulai per bulan</span></div>
            </div>

            <div className="section-head">
              <h2>Tipe Kamar</h2>
              <Link to="/kamar" className="link">Lihat semua kamar</Link>
            </div>
            <div className="type-grid">
              {perTipe.map((t) => (
                <article key={t.tipe_id} className="room-card">
                  <Link to={`/kamar?tipe=${t.nama_tipe}`} className="room-media" aria-label={`Kamar ${t.nama_tipe}`}>
                    <PhotoPlaceholder />
                    <span className="room-tag">{t.jumlah} kamar</span>
                  </Link>
                  <div className="room-body">
                    <span className="room-type"><BedDouble size={15} aria-hidden="true" /> Tipe kamar</span>
                    <h3 className="room-title"><Link to={`/kamar?tipe=${t.nama_tipe}`}>{t.nama_tipe}</Link></h3>
                    <p className="room-codes">Kode kamar: {t.kode.join(', ')}</p>
                    <ul className="chips">
                      {t.fasilitas.map((f) => (
                        <li key={f.fasilitas_id} className="chip">{labelFasilitas(f)}</li>
                      ))}
                    </ul>
                    <p className="room-price">{rupiah(t.harga_sewa)} <span>/bulan</span></p>
                    <div className="room-actions">
                      <Link to={`/kamar?tipe=${t.nama_tipe}`} className="btn btn-outline">Lihat Kamar</Link>
                      <OrderButton pesan={`Halo Admin OMI Cozy Kost, saya tertarik dengan kamar tipe ${t.nama_tipe}.`} />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <aside className="split-side" aria-label="Peta lokasi">
            <div className="sticky">
              <MapEmbed height={420} />
            </div>
          </aside>
        </div>
      </section>

      {/* ---------- Fasilitas ---------- */}
      <section className="section section-alt" id="fasilitas">
        <div className="container">
          <div className="section-head">
            <h2>Fasilitas</h2>
          </div>
          <div className="two-col">
            <div className="card">
              <h3 className="card-title">Fasilitas kamar</h3>
              <div className="table-wrap">
                <table className="table table-compare">
                  <thead>
                    <tr>
                      <th scope="col">Fasilitas</th>
                      {perTipe.map((t) => <th key={t.tipe_id} scope="col" className="ta-center">{t.nama_tipe}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {fasKamar.map((f) => (
                      <tr key={f.fasilitas_id}>
                        <td>{labelFasilitas(f)}</td>
                        {perTipe.map((t) => {
                          const ada = t.fasilitas.some((x) => x.fasilitas_id === f.fasilitas_id);
                          return (
                            <td key={t.tipe_id} className="ta-center">
                              {ada ? <Check size={18} aria-label="Ya" /> : <Minus size={18} className="muted" aria-label="Tidak" />}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card">
              <h3 className="card-title">Fasilitas umum</h3>
              <p className="muted">Dapat digunakan oleh seluruh penghuni.</p>
              <ul className="list-check">
                {fasUmum.map((f) => (
                  <li key={f.fasilitas_id}><Check size={16} aria-hidden="true" /> {labelFasilitas(f)}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Denah ---------- */}
      <section className="section" id="denah">
        <div className="container">
          <div className="section-head">
            <h2>Tata Letak Kamar</h2>
            <Link to="/kamar" className="link">Daftar kamar</Link>
          </div>
          <DenahKos kamar={rooms} />
        </div>
      </section>

      {/* ---------- Alur pemesanan ---------- */}
      <section className="section section-alt" id="cara-pemesanan">
        <div className="container">
          <div className="section-head">
            <h2>Cara Pemesanan</h2>
            <Link to="/pemesanan" className="link">Halaman pemesanan</Link>
          </div>
          <ol className="steps">
            {ALUR.map((a, i) => (
              <li key={a.title} className="step">
                <span className="step-num">{i + 1}</span>
                <a.icon size={20} strokeWidth={1.75} aria-hidden="true" />
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </li>
            ))}
          </ol>
          <div className="center mt-3">
            <Link to="/pemesanan" className="btn btn-primary"><Wallet size={16} /> Mulai Pemesanan</Link>
          </div>
        </div>
      </section>

      {/* ---------- Lokasi ---------- */}
      <section className="section" id="lokasi">
        <div className="container">
          <div className="section-head">
            <h2>Lokasi</h2>
          </div>
          <MapEmbed height={440} className="map-wide" />
        </div>
      </section>
    </>
  );
}

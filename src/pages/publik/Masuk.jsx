import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { UserRound, ShieldCheck } from 'lucide-react';
import Logo from '../../components/Logo.jsx';
import EntityForm from '../../components/EntityForm.jsx';
import { useData } from '../../services/useData.js';
import { list, login } from '../../services/api.js';
import { kolom } from '../../data/schema.js';

export default function Masuk() {
  const loc = useLocation();
  const nav = useNavigate();
  const [peran, setPeran] = useState(loc.state?.peran || 'penghuni');
  const { data } = useData(() => list('kamar'));
  const kamar = data || [];

  // Login penghuni menggunakan nama lengkap dan nomor kamar dari booking yang sedang berjalan.
  const fieldsPenghuni = [
    { ...kolom('penghuni', 'nama_penghuni'), label: 'Nama lengkap' },
    { ...kolom('kamar', 'kode_kamar'), label: 'Nomor kamar', choices: kamar.map((k) => ({ value: k.kode_kamar, label: k.kode_kamar })) },
  ];
  // Tabel admin di database: username dan password_hash.
  const fieldsAdmin = [
    kolom('admin', 'username'),
    { name: 'password', label: 'Password', type: 'varchar', input: 'password', required: true },
  ];

  const masuk = async (d) => {
    await login(peran, d);
    nav(loc.state?.dari || (peran === 'admin' ? '/admin' : '/penghuni'), { replace: true });
  };

  return (
    <div className="auth">
      <div className="auth-card card">
        <div className="auth-logo"><Logo variant="full" /></div>
        <h1 className="auth-title">Masuk</h1>
        <div className="tabs" role="tablist" aria-label="Pilih peran">
          <button type="button" role="tab" aria-selected={peran === 'penghuni'} className={peran === 'penghuni' ? 'active' : ''} onClick={() => setPeran('penghuni')}>
            <UserRound size={16} /> Penghuni
          </button>
          <button type="button" role="tab" aria-selected={peran === 'admin'} className={peran === 'admin' ? 'active' : ''} onClick={() => setPeran('admin')}>
            <ShieldCheck size={16} /> Admin
          </button>
        </div>

        {peran === 'penghuni' ? (
          <EntityForm key={`p-${kamar.length}`} fields={fieldsPenghuni} submitLabel="Masuk sebagai Penghuni" onSubmit={masuk} />
        ) : (
          <EntityForm key="a" fields={fieldsAdmin} submitLabel="Masuk sebagai Admin" onSubmit={masuk} />
        )}

        {peran === 'penghuni' && (
          <p className="auth-foot muted">Gunakan nama lengkap dan nomor kamar sesuai booking yang dicatat admin.</p>
        )}
      </div>
    </div>
  );
}

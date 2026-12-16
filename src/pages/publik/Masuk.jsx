import { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserRound, ShieldCheck } from 'lucide-react';
import Logo from '../../components/Logo.jsx';
import EntityForm from '../../components/EntityForm.jsx';
import { useData } from '../../services/useData.js';
import { list, login } from '../../services/api.js';
import { kolom } from '../../data/schema.js';

export default function Masuk() {
  const [peran, setPeran] = useState('penghuni');
  const { data } = useData(() => list('kamar'));
  const kamar = data || [];

  // Laporan BAB 7.2: login penghuni menggunakan nama lengkap dan nomor kamar.
  const fieldsPenghuni = [
    { ...kolom('penghuni', 'nama_penghuni'), label: 'Nama lengkap' },
    { ...kolom('kamar', 'kode_kamar'), label: 'Nomor kamar', choices: kamar.map((k) => ({ value: k.kode_kamar, label: k.kode_kamar })) },
  ];
  // Tabel ADMIN pada laporan: admin_id, nama_admin, username.
  const fieldsAdmin = [kolom('admin', 'username')];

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
          <EntityForm key={`p-${kamar.length}`} fields={fieldsPenghuni} submitLabel="Masuk sebagai Penghuni" onSubmit={(d) => login('penghuni', d)} />
        ) : (
          <EntityForm key="a" fields={fieldsAdmin} submitLabel="Masuk sebagai Admin" onSubmit={(d) => login('admin', d)} />
        )}

        <p className="auth-foot muted">
          Pratinjau tampilan tanpa data:{' '}
          <Link to={peran === 'penghuni' ? '/penghuni' : '/admin'} className="link">
            {peran === 'penghuni' ? 'Portal Penghuni' : 'Dashboard Admin'}
          </Link>
        </p>
      </div>
    </div>
  );
}

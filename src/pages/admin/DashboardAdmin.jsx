// Halaman untuk aktor ADMIN (laporan BAB 1.2): mengelola penghuni, booking,
// informasi kamar, metode pembayaran, verifikasi pembayaran manual,
// pengaduan, dan pengajuan keluar penghuni.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, Layers, Users, CalendarCheck, Wallet, MessageSquareWarning, LogOut, Pencil, Plus } from 'lucide-react';
import ResourcePage from '../../components/ResourcePage.jsx';
import DataTable from '../../components/DataTable.jsx';
import EntityForm from '../../components/EntityForm.jsx';
import { PageHeader, Card, StatCard, StatusBadge, IntegrasiNotice, DetailList, Modal, Notice } from '../../components/ui.jsx';
import { DetailPembayaran } from '../penghuni/PortalPenghuni.jsx';
import { useData } from '../../services/useData.js';
import { list, update, create, kamarLengkap } from '../../services/api.js';
import { kolom, kolomList, STATUS } from '../../data/schema.js';
import { rupiah, tanggal, waktu, labelFasilitas } from '../../utils/format.js';

const useList = (t) => useData(() => list(t)).data || [];
const badge = (tabel, name) => ({ ...kolom(tabel, name), render: (r) => <StatusBadge value={r[name]} /> });
const tgl = (tabel, name) => ({ ...kolom(tabel, name), render: (r) => tanggal(r[name]) });
const wkt = (tabel, name) => ({ ...kolom(tabel, name), render: (r) => waktu(r[name]) });

/* ======================= Ringkasan ======================= */
export function RingkasanAdmin() {
  const kamar = useList('kamar');
  const tipe = useList('tipe_kamar');
  const penghuni = useList('penghuni');
  const booking = useList('booking');
  const pembayaran = useList('pembayaran');
  const pengaduan = useList('pengaduan');
  const keluar = useList('pengajuan_keluar');
  // Hitungan transaksi hanya ditampilkan bila datanya ada; jika belum, tampil "—".
  const hitung = (rows, fn) => (rows.length ? rows.filter(fn).length : null);
  const statusKamarAda = kamar.some((k) => k.status_kamar);

  return (
    <div className="stack">
      <PageHeader title="Ringkasan" description="Gambaran umum data operasional OMI Cozy Kost." />
      <IntegrasiNotice>Jumlah kamar dan tipe kamar berasal dari laporan. Data penghuni, booking, pembayaran, pengaduan, dan pengajuan keluar akan tampil setelah terhubung ke database SQL.</IntegrasiNotice>
      <div className="stat-grid">
        <StatCard label="Total kamar" value={kamar.length || null} note="Sesuai data kamar pada laporan." icon={BedDouble} />
        <StatCard label="Tipe kamar" value={tipe.length || null} note={tipe.map((t) => t.nama_tipe).join(' & ')} icon={Layers} />
        <StatCard label="Penghuni aktif" value={hitung(penghuni, (p) => p.status_penghuni === 'Aktif')} icon={Users} />
        <StatCard label="Booking aktif" value={hitung(booking, (b) => b.status_booking === 'Aktif')} icon={CalendarCheck} />
        <StatCard label="Menunggu verifikasi" value={hitung(pembayaran, (p) => p.status_pembayaran === 'Menunggu Verifikasi')} icon={Wallet} />
        <StatCard label="Pengaduan menunggu" value={hitung(pengaduan, (p) => p.status_pengaduan === 'Menunggu')} icon={MessageSquareWarning} />
        <StatCard label="Pengajuan keluar menunggu" value={hitung(keluar, (p) => p.status_verifikasi === 'Menunggu')} icon={LogOut} />
      </div>

      <div className="two-col">
        <Card title="Status kamar">
          {statusKamarAda ? (
            <DetailList items={STATUS.kamar.map((s) => [s, kamar.filter((k) => k.status_kamar === s).length])} />
          ) : (
            <p className="muted">Data status kamar belum tersedia.</p>
          )}
        </Card>
        <Card title="Akses cepat">
          <div className="quick">
            <Link to="/admin/penghuni" className="btn btn-outline"><Users size={16} /> Penghuni</Link>
            <Link to="/admin/booking" className="btn btn-outline"><CalendarCheck size={16} /> Booking</Link>
            <Link to="/admin/pembayaran" className="btn btn-outline"><Wallet size={16} /> Verifikasi Pembayaran</Link>
            <Link to="/admin/kamar" className="btn btn-outline"><BedDouble size={16} /> Kamar</Link>
          </div>
        </Card>
      </div>

      <Card title="Pembayaran menunggu verifikasi">
        <DataTable
          columns={[kolom('pembayaran', 'pembayaran_id'), kolom('pembayaran', 'booking_id'), { ...kolom('pembayaran', 'jumlah_bayar'), render: (r) => rupiah(r.jumlah_bayar) }, tgl('pembayaran', 'tanggal_bayar'), badge('pembayaran', 'status_pembayaran')]}
          rows={pembayaran.filter((p) => p.status_pembayaran === 'Menunggu Verifikasi')}
          rowKey={(r) => r.pembayaran_id}
          emptyTitle="Belum ada transaksi."
        />
      </Card>
    </div>
  );
}

/* ======================= Kamar, Tipe Kamar, Fasilitas ======================= */
export function KamarAdmin() {
  const kamar = useData(kamarLengkap).data || [];
  const tipe = useList('tipe_kamar');
  const fasilitas = useList('fasilitas');
  const [tab, setTab] = useState('kamar');
  const [edit, setEdit] = useState(null); // { jenis, row }

  const opsiTipe = tipe.map((t) => ({ value: t.tipe_id, label: `${t.nama_tipe} (${rupiah(t.harga_sewa)})` }));
  const opsiFasilitasKamar = fasilitas.filter((f) => f.jenis_fasilitas === 'Kamar').map((f) => ({ value: f.fasilitas_id, label: labelFasilitas(f) }));

  const formKamar = (isEdit) => [
    ...kolomList('kamar', ['kode_kamar', 'tipe_id', 'status_kamar'], {
      kode_kamar: isEdit ? { input: 'readonly' } : { patternMsg: 'Kode kamar harus 3 digit angka, misalnya 101.', placeholder: '3 digit angka' },
      tipe_id: { choices: opsiTipe },
    }),
    { name: 'fasilitas_id', label: 'Fasilitas kamar', type: 'int', input: 'checklist', choices: opsiFasilitasKamar, help: 'Disimpan ke tabel fasilitas_kamar.' },
  ];
  const formTipe = kolomList('tipe_kamar', ['nama_tipe', 'harga_sewa']);
  const formFasilitas = kolomList('fasilitas', ['nama_fasilitas', 'jenis_fasilitas']);

  const judul = { kamar: 'Kamar', tipe: 'Tipe Kamar', fasilitas: 'Fasilitas' };

  return (
    <div className="stack">
      <PageHeader
        title="Pengelolaan Kamar"
        description="Mengatur informasi kamar, tipe kamar dan harga sewa, serta fasilitas."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setEdit({ jenis: tab, row: null })}>
            <Plus size={16} /> Tambah {judul[tab]}
          </button>
        }
      />
      <Notice>Kode kamar, tipe kamar, harga sewa, dan fasilitas diambil dari laporan. Status kamar belum tersedia; perubahan data akan tersimpan setelah terhubung ke database SQL.</Notice>
      <div className="tabs tabs-line" role="tablist">
        {Object.entries(judul).map(([k, v]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{v}</button>
        ))}
      </div>

      {tab === 'kamar' && (
        <DataTable
          columns={[
            kolom('kamar', 'kode_kamar'),
            { name: 'nama_tipe', label: 'Tipe Kamar', render: (r) => r.nama_tipe },
            { name: 'harga_sewa', label: 'Harga Sewa', align: 'right', render: (r) => rupiah(r.harga_sewa) },
            { name: 'fasilitas', label: 'Fasilitas', showName: false, render: (r) => `${r.fasilitas.length} fasilitas` },
            badge('kamar', 'status_kamar'),
            { name: 'aksi', label: 'Aksi', showName: false, render: (r) => <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEdit({ jenis: 'kamar', row: r })}><Pencil size={14} /> Ubah</button> },
          ]}
          rows={kamar}
          rowKey={(r) => r.kode_kamar}
        />
      )}
      {tab === 'tipe' && (
        <DataTable
          columns={[
            kolom('tipe_kamar', 'tipe_id'),
            kolom('tipe_kamar', 'nama_tipe'),
            { ...kolom('tipe_kamar', 'harga_sewa'), align: 'right', render: (r) => rupiah(r.harga_sewa) },
            { name: 'jumlah', label: 'Jumlah Kamar', showName: false, render: (r) => kamar.filter((k) => k.tipe_id === r.tipe_id).length },
            { name: 'aksi', label: 'Aksi', showName: false, render: (r) => <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEdit({ jenis: 'tipe', row: r })}><Pencil size={14} /> Ubah</button> },
          ]}
          rows={tipe}
          rowKey={(r) => r.tipe_id}
        />
      )}
      {tab === 'fasilitas' && (
        <DataTable
          columns={[
            kolom('fasilitas', 'fasilitas_id'),
            { ...kolom('fasilitas', 'nama_fasilitas'), render: (r) => <>{labelFasilitas(r)} <span className="muted">({r.nama_fasilitas})</span></> },
            kolom('fasilitas', 'jenis_fasilitas'),
            { name: 'aksi', label: 'Aksi', showName: false, render: (r) => <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEdit({ jenis: 'fasilitas', row: r })}><Pencil size={14} /> Ubah</button> },
          ]}
          rows={fasilitas}
          rowKey={(r) => r.fasilitas_id}
        />
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit ? `${edit.row ? 'Ubah' : 'Tambah'} ${judul[edit.jenis]}` : ''}>
        {edit?.jenis === 'kamar' && (
          <EntityForm
            fields={formKamar(!!edit.row)}
            initial={edit.row ? { ...edit.row, fasilitas_id: edit.row.fasilitas.map((f) => f.fasilitas_id) } : undefined}
            onCancel={() => setEdit(null)}
            onSubmit={(d) => (edit.row ? update('kamar', edit.row.kode_kamar, d) : create('kamar', d))}
          />
        )}
        {edit?.jenis === 'tipe' && (
          <EntityForm fields={formTipe} initial={edit.row} onCancel={() => setEdit(null)} onSubmit={(d) => (edit.row ? update('tipe_kamar', edit.row.tipe_id, d) : create('tipe_kamar', d))} />
        )}
        {edit?.jenis === 'fasilitas' && (
          <EntityForm fields={formFasilitas} initial={edit.row} onCancel={() => setEdit(null)} onSubmit={(d) => (edit.row ? update('fasilitas', edit.row.fasilitas_id, d) : create('fasilitas', d))} />
        )}
      </Modal>
    </div>
  );
}

/* ======================= Penghuni ======================= */
export function PenghuniAdmin() {
  const rows = useList('penghuni');
  const booking = useList('booking');
  const fields = kolomList('penghuni', ['nama_penghuni', 'no_telepon', 'status_penghuni'], {
    no_telepon: { input: 'tel', pattern: '^[0-9+ -]{8,20}$', patternMsg: 'No. telepon hanya berisi angka, spasi, +, atau - (8–20 karakter).' },
  });
  return (
    <ResourcePage
      tabel="penghuni"
      title="Pengelolaan Penghuni"
      description="Admin menambahkan penghuni setelah booking disepakati melalui WhatsApp. Data penghuni tidak dihapus; status diubah menjadi Tidak Aktif."
      rows={rows}
      columns={[kolom('penghuni', 'penghuni_id'), kolom('penghuni', 'nama_penghuni'), kolom('penghuni', 'no_telepon'), badge('penghuni', 'status_penghuni')]}
      searchKeys={['nama_penghuni', 'no_telepon']}
      statusKey="status_penghuni"
      statusOptions={STATUS.penghuni}
      formFields={fields}
      addLabel="Tambah Penghuni"
      emptyText="Tabel penghuni masih kosong."
      renderDetail={(p) => (
        <div className="stack">
          <DetailList items={fields.map((f) => [f.label, p[f.name]])} />
          <h3 className="card-title">Ubah data penghuni</h3>
          <EntityForm fields={fields} initial={p} onSubmit={(d) => update('penghuni', p.penghuni_id, d)} />
          <h3 className="card-title">Riwayat booking</h3>
          <DataTable
            columns={[kolom('booking', 'booking_id'), kolom('booking', 'kode_kamar'), tgl('booking', 'tanggal_mulai'), tgl('booking', 'tanggal_selesai'), badge('booking', 'status_booking')]}
            rows={booking.filter((b) => b.penghuni_id === p.penghuni_id)}
            rowKey={(r) => r.booking_id}
          />
        </div>
      )}
    />
  );
}

/* ======================= Booking ======================= */
export function BookingAdmin() {
  const rows = useList('booking');
  const penghuni = useList('penghuni');
  const kamar = useData(kamarLengkap).data || [];
  const namaPenghuni = (id) => penghuni.find((p) => p.penghuni_id === id)?.nama_penghuni ?? id;

  const fields = kolomList('booking', ['penghuni_id', 'kode_kamar', 'admin_id', 'tanggal_mulai', 'tanggal_selesai', 'status_booking'], {
    penghuni_id: {
      choices: penghuni.map((p) => ({ value: p.penghuni_id, label: `${p.nama_penghuni} (${p.status_penghuni})` })),
      help: 'Penghuni lama yang kembali menyewa cukup dipilih di sini; tidak perlu membuat data penghuni baru.',
    },
    kode_kamar: { choices: kamar.map((k) => ({ value: k.kode_kamar, label: `${k.kode_kamar} — ${k.nama_tipe}` })) },
    admin_id: { input: 'readonly', display: 'Admin yang sedang masuk (terisi otomatis setelah integrasi login)' },
  });

  return (
    <ResourcePage
      tabel="booking"
      title="Pengelolaan Booking"
      description="Booking dibuat oleh admin setelah calon penghuni menyepakati penyewaan melalui WhatsApp."
      rows={rows}
      columns={[
        kolom('booking', 'booking_id'),
        { ...kolom('booking', 'penghuni_id'), render: (r) => namaPenghuni(r.penghuni_id) },
        kolom('booking', 'kode_kamar'),
        kolom('booking', 'admin_id'),
        tgl('booking', 'tanggal_mulai'),
        tgl('booking', 'tanggal_selesai'),
        badge('booking', 'status_booking'),
      ]}
      searchKeys={['kode_kamar']}
      statusKey="status_booking"
      statusOptions={STATUS.booking}
      formFields={fields}
      addLabel="Buat Booking"
      formNote={<Notice>Satu kamar maupun satu penghuni tidak boleh memiliki booking Dipesan/Aktif dengan periode yang bertabrakan. Aturan ini diperiksa oleh database.</Notice>}
      formValidate={(v) => (v.tanggal_mulai && v.tanggal_selesai && v.tanggal_selesai <= v.tanggal_mulai ? { tanggal_selesai: 'Tanggal selesai harus setelah tanggal mulai.' } : {})}
      emptyText="Belum ada booking yang dicatat."
      renderDetail={(b) => (
        <div className="stack">
          <DetailList items={[['ID booking', b.booking_id], ['Penghuni', namaPenghuni(b.penghuni_id)], ['Kamar', b.kode_kamar], ['Admin', b.admin_id], ['Tanggal mulai', tanggal(b.tanggal_mulai)], ['Tanggal selesai', tanggal(b.tanggal_selesai)], ['Status', <StatusBadge key="s" value={b.status_booking} />]]} />
          <h3 className="card-title">Ubah status booking</h3>
          <EntityForm fields={[kolom('booking', 'status_booking')]} initial={b} onSubmit={(d) => update('booking', b.booking_id, d)} />
        </div>
      )}
    />
  );
}

/* ======================= Pembayaran ======================= */
export function PembayaranAdmin() {
  const rows = useList('pembayaran');
  const metode = useList('metode_pembayaran');
  const bukti = useList('bukti_pembayaran');
  return (
    <ResourcePage
      tabel="pembayaran"
      title="Verifikasi Pembayaran"
      description="Admin memeriksa bukti pembayaran secara manual lalu menetapkan status Terverifikasi atau Ditolak."
      rows={rows}
      columns={[
        kolom('pembayaran', 'pembayaran_id'),
        kolom('pembayaran', 'booking_id'),
        { ...kolom('pembayaran', 'metode_id'), render: (r) => metode.find((m) => m.metode_id === r.metode_id)?.nama_metode ?? r.metode_id },
        { ...kolom('pembayaran', 'jumlah_bayar'), align: 'right', render: (r) => rupiah(r.jumlah_bayar) },
        tgl('pembayaran', 'tanggal_bayar'),
        badge('pembayaran', 'status_pembayaran'),
        kolom('pembayaran', 'admin_id'),
        wkt('pembayaran', 'tanggal_verifikasi'),
      ]}
      searchKeys={['pembayaran_id', 'booking_id']}
      statusKey="status_pembayaran"
      statusOptions={STATUS.pembayaran}
      emptyText="Belum ada transaksi."
      renderDetail={(p) => <VerifikasiPembayaran p={p} metode={metode} bukti={bukti.filter((b) => b.pembayaran_id === p.pembayaran_id)} />}
    />
  );
}

function VerifikasiPembayaran({ p, metode, bukti }) {
  const [msg, setMsg] = useState(null);
  const proses = async (status) => {
    try {
      await update('pembayaran', p.pembayaran_id, { status_pembayaran: status });
    } catch (e) {
      setMsg(e.message);
    }
  };
  return (
    <div className="stack">
      <DetailPembayaran p={p} bukti={bukti} metode={metode} />
      {p.status_pembayaran === 'Menunggu Verifikasi' && (
        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => proses('Ditolak')}>Tolak</button>
          <button type="button" className="btn btn-primary" onClick={() => proses('Terverifikasi')}>Verifikasi</button>
        </div>
      )}
      {msg && <Notice>{msg}</Notice>}
    </div>
  );
}

/* ======================= Metode Pembayaran ======================= */
export function MetodeAdmin() {
  const rows = useList('metode_pembayaran');
  const fields = kolomList('metode_pembayaran', ['nama_metode', 'jenis_metode', 'nomor_rekening', 'nama_pemilik', 'instruksi_pembayaran', 'status_aktif']);
  return (
    <ResourcePage
      tabel="metode_pembayaran"
      title="Metode Pembayaran"
      description="Admin dapat menambahkan, mengubah, mengaktifkan, atau menonaktifkan metode pembayaran tanpa menghapus riwayat."
      rows={rows}
      columns={[
        kolom('metode_pembayaran', 'metode_id'),
        kolom('metode_pembayaran', 'nama_metode'),
        kolom('metode_pembayaran', 'jenis_metode'),
        kolom('metode_pembayaran', 'nomor_rekening'),
        kolom('metode_pembayaran', 'nama_pemilik'),
        badge('metode_pembayaran', 'status_aktif'),
      ]}
      searchKeys={['nama_metode', 'jenis_metode']}
      statusKey="status_aktif"
      statusOptions={[{ value: 'true', label: 'Aktif' }, { value: 'false', label: 'Nonaktif' }]}
      formFields={fields}
      addLabel="Tambah Metode"
      emptyText="Belum ada metode pembayaran."
      renderDetail={(m) => (
        <div className="stack">
          <EntityForm fields={fields} initial={m} submitLabel="Simpan Perubahan" onSubmit={(d) => update('metode_pembayaran', m.metode_id, d)} />
        </div>
      )}
    />
  );
}

/* ======================= Pengaduan ======================= */
export function PengaduanAdmin() {
  const rows = useList('pengaduan');
  const penghuni = useList('penghuni');
  const nama = (id) => penghuni.find((p) => p.penghuni_id === id)?.nama_penghuni ?? id;
  return (
    <ResourcePage
      tabel="pengaduan"
      title="Pengaduan"
      description="Laporan atau keluhan penghuni yang ditangani dan diperbarui statusnya oleh admin."
      rows={rows}
      columns={[
        kolom('pengaduan', 'pengaduan_id'),
        { ...kolom('pengaduan', 'penghuni_id'), render: (r) => nama(r.penghuni_id) },
        kolom('pengaduan', 'isi_pengaduan'),
        wkt('pengaduan', 'tanggal_pengaduan'),
        badge('pengaduan', 'status_pengaduan'),
        kolom('pengaduan', 'admin_id'),
      ]}
      searchKeys={['isi_pengaduan']}
      statusKey="status_pengaduan"
      statusOptions={STATUS.pengaduan}
      emptyText="Belum ada pengaduan."
      renderDetail={(p) => (
        <div className="stack">
          <DetailList items={[['Penghuni', nama(p.penghuni_id)], ['Tanggal', waktu(p.tanggal_pengaduan)], ['Isi pengaduan', p.isi_pengaduan], ['Status', <StatusBadge key="s" value={p.status_pengaduan} />]]} />
          <EntityForm fields={[kolom('pengaduan', 'status_pengaduan')]} initial={p} submitLabel="Perbarui Status" onSubmit={(d) => update('pengaduan', p.pengaduan_id, d)} />
        </div>
      )}
    />
  );
}

/* ======================= Pengajuan Keluar ======================= */
export function PengajuanKeluarAdmin() {
  const rows = useList('pengajuan_keluar');
  return (
    <ResourcePage
      tabel="pengajuan_keluar"
      title="Pengajuan Keluar"
      description="Admin menyetujui atau menolak permohonan penghuni untuk mengakhiri masa sewa."
      rows={rows}
      columns={[
        kolom('pengajuan_keluar', 'pengajuan_id'),
        kolom('pengajuan_keluar', 'booking_id'),
        tgl('pengajuan_keluar', 'tanggal_pengajuan'),
        tgl('pengajuan_keluar', 'tanggal_keluar'),
        kolom('pengajuan_keluar', 'alasan'),
        badge('pengajuan_keluar', 'status_verifikasi'),
        kolom('pengajuan_keluar', 'admin_id'),
      ]}
      statusKey="status_verifikasi"
      statusOptions={STATUS.pengajuanKeluar}
      searchKeys={['booking_id']}
      emptyText="Belum ada pengajuan keluar."
      extra={<Notice>Jika pengajuan disetujui, status booking menjadi Selesai dan status penghuni menjadi Tidak Aktif apabila tidak memiliki booking Dipesan/Aktif lainnya.</Notice>}
      renderDetail={(p) => <ProsesPengajuan p={p} />}
    />
  );
}

function ProsesPengajuan({ p }) {
  const [msg, setMsg] = useState(null);
  const proses = async (status) => {
    try {
      await update('pengajuan_keluar', p.pengajuan_id, { status_verifikasi: status });
    } catch (e) {
      setMsg(e.message);
    }
  };
  return (
    <div className="stack">
      <DetailList items={[['Booking', p.booking_id], ['Tanggal pengajuan', tanggal(p.tanggal_pengajuan)], ['Tanggal keluar', tanggal(p.tanggal_keluar)], ['Alasan', p.alasan], ['Status', <StatusBadge key="s" value={p.status_verifikasi} />]]} />
      {p.status_verifikasi === 'Menunggu' && (
        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => proses('Ditolak')}>Tolak</button>
          <button type="button" className="btn btn-primary" onClick={() => proses('Disetujui')}>Setujui</button>
        </div>
      )}
      {msg && <Notice>{msg}</Notice>}
    </div>
  );
}

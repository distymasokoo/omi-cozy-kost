// Halaman untuk aktor ADMIN (laporan BAB 1.2): mengelola penghuni, booking,
// informasi kamar dan fasilitas, metode pembayaran, verifikasi pembayaran manual,
// tagihan sewa, pengaduan, dan pengajuan keluar penghuni.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, Users, CalendarCheck, Wallet, MessageSquareWarning, LogOut, Pencil, Plus, Receipt, DoorOpen, AlarmClock } from 'lucide-react';
import ResourcePage from '../../components/ResourcePage.jsx';
import DataTable from '../../components/DataTable.jsx';
import EntityForm from '../../components/EntityForm.jsx';
import { PageHeader, Card, StatCard, StatusBadge, DetailList, Modal, Notice } from '../../components/ui.jsx';
import { DetailPembayaran } from '../penghuni/PortalPenghuni.jsx';
import { useData } from '../../services/useData.js';
import { list, update, create, kamarLengkap, ringkasan } from '../../services/api.js';
import { kolom, kolomList, STATUS } from '../../data/schema.js';
import { rupiah, tanggal, waktu, bulan, labelFasilitas } from '../../utils/format.js';

const useList = (t) => useData(() => list(t)).data || [];
const badge = (tabel, name) => ({ ...kolom(tabel, name), render: (r) => <StatusBadge value={r[name]} /> });
const tgl = (tabel, name) => ({ ...kolom(tabel, name), render: (r) => tanggal(r[name]) });
const wkt = (tabel, name) => ({ ...kolom(tabel, name), render: (r) => waktu(r[name]) });
const uang = (tabel, name) => ({ ...kolom(tabel, name), align: 'right', render: (r) => rupiah(r[name]) });
const tanggalValid = (v) =>
  v.tanggal_mulai && v.tanggal_selesai && v.tanggal_selesai <= v.tanggal_mulai ? { tanggal_selesai: 'Tanggal selesai harus setelah tanggal mulai.' } : {};

/** Label booking yang mudah dibaca: "#3 · Nama · Kamar 201". */
function useLabelBooking() {
  const booking = useList('booking');
  const penghuni = useList('penghuni');
  const nama = (id) => penghuni.find((p) => p.penghuni_id === id)?.nama_penghuni;
  const label = (id) => {
    const b = booking.find((x) => x.booking_id === id);
    return b ? `#${b.booking_id} · ${nama(b.penghuni_id) ?? `Penghuni ${b.penghuni_id}`} · Kamar ${b.kode_kamar}` : id ?? '—';
  };
  return { booking, penghuni, nama, label };
}

/* ======================= Ringkasan ======================= */
export function RingkasanAdmin() {
  // Angka utama dari ringkasan database (laporan BAB 5.8.4).
  const v = useData(ringkasan).data;
  const kamar = useList('kamar');
  const pembayaran = useList('pembayaran');
  const pengaduan = useList('pengaduan');
  const keluar = useList('pengajuan_keluar');
  const angka = (x) => (x === undefined || x === null ? null : Number(x));
  const hitung = (rows, fn) => rows.filter(fn).length;

  return (
    <div className="stack">
      <PageHeader title="Ringkasan" description="Gambaran umum data operasional OMI Cozy Kost." />
      <div className="stat-grid">
        <StatCard label="Total kamar" value={angka(v?.total_kamar)} icon={BedDouble} />
        <StatCard label="Kamar terisi" value={angka(v?.kamar_terisi)} icon={BedDouble} />
        <StatCard label="Kamar tersedia" value={angka(v?.kamar_tersedia)} icon={DoorOpen} />
        <StatCard label="Total penghuni" value={angka(v?.total_penghuni)} icon={Users} />
        <StatCard label="Tagihan belum dibayar" value={angka(v?.tagihan_belum_dibayar)} icon={Receipt} />
        <StatCard label="Tagihan terlambat" value={angka(v?.tagihan_terlambat)} icon={AlarmClock} />
        <StatCard label="Menunggu verifikasi" value={hitung(pembayaran, (p) => p.status_pembayaran === 'Menunggu Verifikasi')} icon={Wallet} />
        <StatCard label="Pengaduan menunggu" value={hitung(pengaduan, (p) => p.status_pengaduan === 'Menunggu')} icon={MessageSquareWarning} />
        <StatCard label="Pengajuan keluar menunggu" value={hitung(keluar, (p) => p.status_verifikasi === 'Menunggu')} icon={LogOut} />
      </div>

      <div className="two-col">
        <Card title="Status kamar">
          {kamar.length ? (
            <DetailList items={STATUS.kamar.map((s) => [s, kamar.filter((k) => k.status_kamar === s).length])} />
          ) : (
            <p className="muted">Data kamar belum tersedia.</p>
          )}
        </Card>
        <Card title="Akses cepat">
          <div className="quick">
            <Link to="/admin/penghuni" className="btn btn-outline"><Users size={16} /> Penghuni</Link>
            <Link to="/admin/booking" className="btn btn-outline"><CalendarCheck size={16} /> Booking</Link>
            <Link to="/admin/tagihan" className="btn btn-outline"><Receipt size={16} /> Tagihan</Link>
            <Link to="/admin/pembayaran" className="btn btn-outline"><Wallet size={16} /> Verifikasi Pembayaran</Link>
          </div>
        </Card>
      </div>

      <Card title="Pembayaran menunggu verifikasi">
        <DataTable
          columns={[kolom('pembayaran', 'pembayaran_id'), kolom('pembayaran', 'booking_id'), uang('pembayaran', 'jumlah_bayar'), tgl('pembayaran', 'tanggal_bayar'), badge('pembayaran', 'status_pembayaran')]}
          rows={pembayaran.filter((p) => p.status_pembayaran === 'Menunggu Verifikasi')}
          rowKey={(r) => r.pembayaran_id}
          emptyTitle="Belum ada transaksi."
        />
      </Card>
    </div>
  );
}

/* ======================= Kamar, Tipe Kamar, Fasilitas ======================= */
// Status kamar Tersedia/Dipesan/Terisi diperbarui otomatis oleh trigger dari data booking;
// admin hanya menonaktifkan kamar atau mengaktifkannya kembali.
const OPSI_AKTIF_KAMAR = [
  { value: 'Aktif', label: 'Aktif (status mengikuti booking)' },
  { value: 'Tidak Aktif', label: 'Tidak Aktif' },
];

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
      kode_kamar: isEdit ? { input: 'readonly' } : { patternMsg: 'Kode kamar harus 3 digit angka, misalnya 201.', placeholder: '3 digit angka' },
      tipe_id: { choices: opsiTipe },
      status_kamar: {
        options: undefined,
        choices: OPSI_AKTIF_KAMAR,
        default: 'Aktif',
        help: 'Pilih Tidak Aktif bila kamar sedang tidak disewakan. Selain itu, status Tersedia, Dipesan, atau Terisi berubah sendiri mengikuti booking kamar.',
      },
    }),
    { name: 'fasilitas_id', label: 'Fasilitas kamar', type: 'int', input: 'checklist', choices: opsiFasilitasKamar, help: 'Centang fasilitas yang ada di kamar ini.' },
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
            uang('tipe_kamar', 'harga_sewa'),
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
            kolom('fasilitas', 'nama_fasilitas'),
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
            initial={
              edit.row
                ? { ...edit.row, status_kamar: edit.row.status_kamar === 'Tidak Aktif' ? 'Tidak Aktif' : 'Aktif', fasilitas_id: edit.row.fasilitas.map((f) => f.fasilitas_id) }
                : undefined
            }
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
  const fields = kolomList('penghuni', ['nama_penghuni', 'no_telepon'], {
    no_telepon: { input: 'tel', pattern: '^[0-9+ -]{8,20}$', patternMsg: 'No. telepon hanya berisi angka, spasi, +, atau - (8–20 karakter).' },
  });
  return (
    <ResourcePage
      tabel="penghuni"
      title="Pengelolaan Penghuni"
      description="Admin menambahkan penghuni setelah booking disepakati melalui WhatsApp. Data penghuni tidak dihapus."
      rows={rows}
      columns={[kolom('penghuni', 'penghuni_id'), kolom('penghuni', 'nama_penghuni'), kolom('penghuni', 'no_telepon'), badge('penghuni', 'status_penghuni')]}
      searchKeys={['nama_penghuni', 'no_telepon']}
      statusKey="status_penghuni"
      statusOptions={STATUS.penghuni}
      formFields={fields}
      addLabel="Tambah Penghuni"
      extra={<Notice>Status penghuni berubah sendiri: Aktif selama penghuni sedang menyewa kamar, dan Tidak Aktif bila tidak sedang menyewa.</Notice>}
      emptyText="Tabel penghuni masih kosong."
      renderDetail={(p) => (
        <div className="stack">
          <DetailList items={[...fields.map((f) => [f.label, p[f.name]]), ['Status penghuni', <StatusBadge key="s" value={p.status_penghuni} />]]} />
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
  const opsiKamar = kamar.map((k) => ({ value: k.kode_kamar, label: `${k.kode_kamar} — ${k.nama_tipe} (${k.status_kamar})` }));

  const fields = kolomList('booking', ['penghuni_id', 'kode_kamar', 'admin_id', 'tanggal_mulai', 'tanggal_selesai', 'status_booking'], {
    penghuni_id: {
      choices: penghuni.map((p) => ({ value: p.penghuni_id, label: `${p.nama_penghuni} (${p.status_penghuni})` })),
      help: 'Penghuni lama yang kembali menyewa cukup dipilih di sini; tidak perlu membuat data penghuni baru.',
    },
    kode_kamar: { choices: opsiKamar },
    admin_id: { input: 'readonly', display: 'Admin yang sedang masuk (terisi otomatis)' },
  });
  const fieldsUbah = kolomList('booking', ['kode_kamar', 'tanggal_mulai', 'tanggal_selesai', 'status_booking'], { kode_kamar: { choices: opsiKamar } });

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
      formNote={
        <Notice>
          Satu kamar maupun satu penghuni tidak boleh memiliki booking Dipesan/Aktif dengan periode yang bertabrakan, dan kamar Tidak Aktif tidak dapat dibooking.
          Status kamar dan penghuni akan menyesuaikan sendiri.
        </Notice>
      }
      formValidate={tanggalValid}
      emptyText="Belum ada booking yang dicatat."
      renderDetail={(b) => (
        <div className="stack">
          <DetailList items={[['ID booking', b.booking_id], ['Penghuni', namaPenghuni(b.penghuni_id)], ['Kamar', b.kode_kamar], ['Admin', b.admin_id], ['Tanggal mulai', tanggal(b.tanggal_mulai)], ['Tanggal selesai', tanggal(b.tanggal_selesai)], ['Status', <StatusBadge key="s" value={b.status_booking} />]]} />
          <h3 className="card-title">Ubah booking</h3>
          <EntityForm fields={fieldsUbah} initial={b} validate={tanggalValid} onSubmit={(d) => update('booking', b.booking_id, d)} />
        </div>
      )}
    />
  );
}

/* ======================= Tagihan ======================= */
export function TagihanAdmin() {
  const rows = useList('tagihan');
  const pembayaran = useList('pembayaran');
  const { booking, label } = useLabelBooking();
  const pembayaranTagihan = (id) => pembayaran.find((p) => p.tagihan_id === id);

  const fieldsTambah = kolomList('tagihan', ['booking_id', 'periode_bulan', 'tanggal_jatuh_tempo', 'jumlah_tagihan', 'catatan_admin'], {
    booking_id: { choices: booking.map((b) => ({ value: b.booking_id, label: label(b.booking_id) })) },
    periode_bulan: { help: 'Isi dengan tanggal 1 pada bulan tagihan.' },
  });
  const fieldsUbah = kolomList('tagihan', ['periode_bulan', 'tanggal_jatuh_tempo', 'jumlah_tagihan', 'status_tagihan', 'catatan_admin']);

  return (
    <ResourcePage
      tabel="tagihan"
      title="Tagihan Sewa"
      description="Tagihan bulanan setiap booking. Admin dapat memperbarui jumlah tagihan, tanggal jatuh tempo, periode, status, dan catatan."
      rows={rows}
      columns={[
        kolom('tagihan', 'tagihan_id'),
        { ...kolom('tagihan', 'booking_id'), render: (r) => label(r.booking_id) },
        { ...kolom('tagihan', 'periode_bulan'), render: (r) => bulan(r.periode_bulan) },
        tgl('tagihan', 'tanggal_jatuh_tempo'),
        uang('tagihan', 'jumlah_tagihan'),
        badge('tagihan', 'status_tagihan'),
        tgl('tagihan', 'tanggal_pelunasan'),
      ]}
      searchKeys={['booking_id']}
      statusKey="status_tagihan"
      statusOptions={STATUS.tagihan}
      formFields={fieldsTambah}
      addLabel="Tambah Tagihan"
      extra={
        <Notice>
          Tagihan sewa dibuat otomatis setiap bulan, dimulai dari bulan kedua masa sewa. Batas pembayarannya adalah hari terakhir
          setiap bulan. Tagihan yang belum dibayar setelah batas itu ditandai Terlambat, dan berubah menjadi Lunas setelah admin memverifikasi pembayarannya.
        </Notice>
      }
      emptyText="Belum ada tagihan."
      renderDetail={(t) => {
        const p = pembayaranTagihan(t.tagihan_id);
        return (
          <div className="stack">
            <DetailList
              items={[
                ['Booking', label(t.booking_id)],
                ['Periode', bulan(t.periode_bulan)],
                ['Jatuh tempo', tanggal(t.tanggal_jatuh_tempo)],
                ['Jumlah tagihan', rupiah(t.jumlah_tagihan)],
                ['Status', <StatusBadge key="s" value={t.status_tagihan} />],
                ['Tanggal pelunasan', tanggal(t.tanggal_pelunasan)],
                ['Pembayaran', p ? <span key="p">#{p.pembayaran_id} · <StatusBadge value={p.status_pembayaran} /></span> : 'Belum ada pembayaran'],
                ['Catatan admin', t.catatan_admin || '—'],
              ]}
            />
            <h3 className="card-title">Ubah tagihan</h3>
            <EntityForm fields={fieldsUbah} initial={t} submitLabel="Simpan Perubahan" onSubmit={(d) => update('tagihan', t.tagihan_id, d)} />
          </div>
        );
      }}
    />
  );
}

/* ======================= Pembayaran ======================= */
export function PembayaranAdmin() {
  const rows = useList('pembayaran');
  const metode = useList('metode_pembayaran');
  const bukti = useList('bukti_pembayaran');
  const tagihan = useList('tagihan');
  const periode = (id) => (id ? bulan(tagihan.find((t) => t.tagihan_id === id)?.periode_bulan) : 'Pembayaran awal');
  return (
    <ResourcePage
      tabel="pembayaran"
      title="Verifikasi Pembayaran"
      description="Admin memeriksa bukti pembayaran secara manual lalu menetapkan status Terverifikasi atau Ditolak."
      rows={rows}
      columns={[
        kolom('pembayaran', 'pembayaran_id'),
        kolom('pembayaran', 'booking_id'),
        { ...kolom('pembayaran', 'tagihan_id'), render: (r) => periode(r.tagihan_id) },
        { ...kolom('pembayaran', 'metode_id'), render: (r) => metode.find((m) => m.metode_id === r.metode_id)?.nama_metode ?? r.metode_id },
        uang('pembayaran', 'jumlah_bayar'),
        tgl('pembayaran', 'tanggal_bayar'),
        badge('pembayaran', 'status_pembayaran'),
        kolom('pembayaran', 'admin_id'),
        wkt('pembayaran', 'tanggal_verifikasi'),
      ]}
      searchKeys={['pembayaran_id', 'booking_id']}
      statusKey="status_pembayaran"
      statusOptions={STATUS.pembayaran}
      extra={<Notice>Setelah pembayaran tagihan diverifikasi, tagihan tersebut otomatis berubah menjadi Lunas.</Notice>}
      emptyText="Belum ada transaksi."
      renderDetail={(p) => <VerifikasiPembayaran p={p} metode={metode} tagihan={tagihan} bukti={bukti.filter((b) => b.pembayaran_id === p.pembayaran_id)} />}
    />
  );
}

function VerifikasiPembayaran({ p, metode, tagihan, bukti }) {
  const [msg, setMsg] = useState(null);
  const [selesai, setSelesai] = useState(null);
  const proses = async (status) => {
    try {
      await update('pembayaran', p.pembayaran_id, { status_pembayaran: status });
      setSelesai(status);
    } catch (e) {
      setMsg(e.message);
    }
  };
  return (
    <div className="stack">
      <DetailPembayaran p={p} bukti={bukti} metode={metode} tagihan={tagihan} />
      {selesai && <Notice tone="success">Status pembayaran diperbarui menjadi {selesai}.</Notice>}
      {!selesai && p.status_pembayaran === 'Menunggu Verifikasi' && (
        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => proses('Ditolak')}>Tolak</button>
          <button type="button" className="btn btn-primary" onClick={() => proses('Terverifikasi')}>Verifikasi</button>
        </div>
      )}
      {msg && <Notice tone="warning">{msg}</Notice>}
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
  const { label } = useLabelBooking();
  return (
    <ResourcePage
      tabel="pengajuan_keluar"
      title="Pengajuan Keluar"
      description="Admin menyetujui atau menolak permohonan penghuni untuk mengakhiri masa sewa."
      rows={rows}
      columns={[
        kolom('pengajuan_keluar', 'pengajuan_id'),
        { ...kolom('pengajuan_keluar', 'booking_id'), render: (r) => label(r.booking_id) },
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
      extra={
        <Notice>
          Pengajuan hanya dapat disetujui untuk booking Aktif, dengan tanggal keluar setelah tanggal mulai sewa dan tidak melewati hari ini. Setelah disetujui,
          masa sewa penghuni otomatis berakhir pada tanggal keluar tersebut, dan status kamar serta penghuni ikut menyesuaikan.
        </Notice>
      }
      renderDetail={(p) => <ProsesPengajuan p={p} label={label} />}
    />
  );
}

function ProsesPengajuan({ p, label }) {
  const [msg, setMsg] = useState(null);
  const [selesai, setSelesai] = useState(null);
  const [tglKeluar, setTglKeluar] = useState(p.tanggal_keluar || '');
  const proses = async (status) => {
    setMsg(null);
    try {
      await update('pengajuan_keluar', p.pengajuan_id, { status_verifikasi: status, tanggal_keluar: tglKeluar || null });
      setSelesai(status);
    } catch (e) {
      setMsg(e.message);
    }
  };
  return (
    <div className="stack">
      <DetailList items={[['Booking', label(p.booking_id)], ['Tanggal pengajuan', tanggal(p.tanggal_pengajuan)], ['Tanggal keluar', tanggal(p.tanggal_keluar)], ['Alasan', p.alasan], ['Status', <StatusBadge key="s" value={p.status_verifikasi} />]]} />
      {selesai && <Notice tone="success">Pengajuan keluar {selesai.toLowerCase()}.</Notice>}
      {!selesai && p.status_verifikasi === 'Menunggu' && (
        <>
          <label className="field">
            <span className="label">Tanggal keluar</span>
            <input type="date" className="input" value={tglKeluar} onChange={(e) => setTglKeluar(e.target.value)} />
            <span className="field-help">Dapat disesuaikan admin sebelum menyetujui pengajuan.</span>
          </label>
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => proses('Ditolak')}>Tolak</button>
            <button type="button" className="btn btn-primary" onClick={() => proses('Disetujui')}>Setujui</button>
          </div>
        </>
      )}
      {msg && <Notice tone="warning">{msg}</Notice>}
    </div>
  );
}

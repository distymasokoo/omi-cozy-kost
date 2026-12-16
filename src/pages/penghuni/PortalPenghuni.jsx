// Halaman untuk aktor PENGHUNI (laporan BAB 1.2):
// melihat informasi sewa, tagihan, status & riwayat pembayaran, metode pembayaran,
// mengunggah bukti pembayaran, menyampaikan pengaduan, dan mengajukan keluar.
import { useState } from 'react';
import { Upload } from 'lucide-react';
import { PageHeader, Card, DetailList, StatusBadge, EmptyState, Modal } from '../../components/ui.jsx';
import DataTable from '../../components/DataTable.jsx';
import EntityForm from '../../components/EntityForm.jsx';
import { useData, useSesi } from '../../services/useData.js';
import { list, create, bukaBukti } from '../../services/api.js';
import { kolom, kolomList } from '../../data/schema.js';
import { rupiah, tanggal, waktu, bulan, hariIni } from '../../utils/format.js';

const useList = (t) => useData(() => list(t)).data || [];

/* ======================= Informasi Sewa ======================= */
export function InfoSewa() {
  const booking = useList('booking');
  const dataPenghuni = useList('penghuni');
  const s = useSesi();
  const penghuni = dataPenghuni[0] || s?.user || {};
  const aktif = booking.find((b) => b.status_booking === 'Aktif' || b.status_booking === 'Dipesan');
  return (
    <div className="stack">
      <PageHeader title="Informasi Sewa" description="Data diri penghuni, booking yang sedang berjalan, dan riwayat booking." />
      <div className="two-col">
        <Card title="Data penghuni">
          <DetailList
            items={[
              [kolom('penghuni', 'nama_penghuni').label, penghuni.nama_penghuni],
              [kolom('penghuni', 'no_telepon').label, penghuni.no_telepon],
              [kolom('penghuni', 'status_penghuni').label, penghuni.status_penghuni && <StatusBadge key="s" value={penghuni.status_penghuni} />],
            ]}
          />
        </Card>
        <Card title="Booking saat ini">
          {aktif ? (
            <DetailList
              items={[
                ['Kamar', aktif.kode_kamar],
                ['Tanggal mulai', tanggal(aktif.tanggal_mulai)],
                ['Tanggal selesai', tanggal(aktif.tanggal_selesai)],
                ['Status booking', <StatusBadge key="s" value={aktif.status_booking} />],
              ]}
            />
          ) : (
            <EmptyState compact title="Belum ada data booking.">Informasi sewa akan ditampilkan setelah admin mencatat booking.</EmptyState>
          )}
        </Card>
      </div>
      <Card title="Riwayat booking">
        <DataTable
          columns={[
            ...kolomList('booking', ['booking_id', 'kode_kamar', 'tanggal_mulai', 'tanggal_selesai']).map((c) =>
              c.type === 'date' ? { ...c, render: (r) => tanggal(r[c.name]) } : c
            ),
            { ...kolom('booking', 'status_booking'), render: (r) => <StatusBadge value={r.status_booking} /> },
          ]}
          rows={booking}
          rowKey={(r) => r.booking_id}
          emptyText="Belum ada riwayat booking."
        />
      </Card>
    </div>
  );
}

/* ======================= Tagihan & Pembayaran ======================= */
const BAYAR_TAGIHAN = 'tagihan';
const BAYAR_AWAL = 'awal';

export function PembayaranPenghuni() {
  const pembayaran = useList('pembayaran');
  const metode = useList('metode_pembayaran').filter((m) => m.status_aktif);
  const booking = useList('booking');
  const bukti = useList('bukti_pembayaran');
  const tagihan = useList('tagihan');
  const [kirim, setKirim] = useState(null); // { jenis, tagihan_id }
  const [detail, setDetail] = useState(null);
  const [tambahBukti, setTambahBukti] = useState(null); // pembayaran_id atau ''

  const pembayaranTagihan = (id) => pembayaran.find((p) => p.tagihan_id === id);
  // Satu tagihan hanya memiliki satu data pembayaran (laporan BAB 4.3).
  const bisaDibayar = tagihan.filter((t) => ['Belum Dibayar', 'Terlambat'].includes(t.status_tagihan) && !pembayaranTagihan(t.tagihan_id));
  const periode = (id) => (id ? bulan(tagihan.find((t) => t.tagihan_id === id)?.periode_bulan) : 'Pembayaran awal');

  const opsiMetode = metode.map((m) => ({ value: m.metode_id, label: `${m.nama_metode} (${m.jenis_metode})` }));
  const fileBukti = { ...kolom('bukti_pembayaran', 'file_bukti'), input: 'file', accept: 'image/*,application/pdf', help: 'Format gambar atau PDF, maksimal 3 MB.' };
  const umum = [
    { ...kolom('pembayaran', 'metode_id'), choices: opsiMetode },
    { ...kolom('pembayaran', 'tanggal_bayar'), default: hariIni() },
    fileBukti,
    kolom('bukti_pembayaran', 'keterangan'),
  ];
  const fieldsTagihan = [
    {
      ...kolom('pembayaran', 'tagihan_id'),
      required: true,
      full: true,
      choices: bisaDibayar.map((t) => ({ value: t.tagihan_id, label: `${bulan(t.periode_bulan)} · ${rupiah(t.jumlah_tagihan)} · ${t.status_tagihan}` })),
      help: 'Pembayaran tagihan bulanan harus penuh sesuai nominal tagihan.',
    },
    ...umum,
  ];
  const fieldsAwal = [
    {
      ...kolom('pembayaran', 'booking_id'),
      choices: booking.filter((b) => ['Dipesan', 'Aktif'].includes(b.status_booking)).map((b) => ({ value: b.booking_id, label: `#${b.booking_id} · Kamar ${b.kode_kamar}` })),
    },
    kolom('pembayaran', 'jumlah_bayar'),
    ...umum,
  ];
  const fieldsBukti = [
    { ...kolom('bukti_pembayaran', 'pembayaran_id'), choices: pembayaran.map((p) => ({ value: p.pembayaran_id, label: `#${p.pembayaran_id} · ${periode(p.tagihan_id)} · ${rupiah(p.jumlah_bayar)} · ${p.status_pembayaran}` })) },
    fileBukti,
    kolom('bukti_pembayaran', 'keterangan'),
  ];

  const kirimTagihan = (d) => {
    const t = tagihan.find((x) => x.tagihan_id === d.tagihan_id);
    if (!t) throw new Error('Tagihan tidak ditemukan.');
    return create('pembayaran', { ...d, booking_id: t.booking_id, jumlah_bayar: Number(t.jumlah_tagihan) });
  };

  return (
    <div className="stack">
      <PageHeader
        title="Tagihan & Pembayaran"
        description="Tagihan sewa bulanan, metode pembayaran, unggah bukti pembayaran, dan riwayat pembayaran."
        actions={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setTambahBukti('')}><Upload size={16} /> Unggah Bukti Tambahan</button>
            <button type="button" className="btn btn-primary" onClick={() => setKirim({ jenis: BAYAR_TAGIHAN })}><Upload size={16} /> Kirim Pembayaran</button>
          </>
        }
      />

      <Card title="Tagihan sewa">
        <DataTable
          columns={[
            { ...kolom('tagihan', 'periode_bulan'), render: (r) => bulan(r.periode_bulan) },
            { ...kolom('tagihan', 'tanggal_jatuh_tempo'), render: (r) => tanggal(r.tanggal_jatuh_tempo) },
            { ...kolom('tagihan', 'jumlah_tagihan'), align: 'right', render: (r) => rupiah(r.jumlah_tagihan) },
            { ...kolom('tagihan', 'status_tagihan'), render: (r) => <StatusBadge value={r.status_tagihan} /> },
            { ...kolom('tagihan', 'tanggal_pelunasan'), render: (r) => tanggal(r.tanggal_pelunasan) },
            {
              name: 'aksi',
              label: 'Pembayaran',
              showName: false,
              render: (r) => {
                const p = pembayaranTagihan(r.tagihan_id);
                if (p) return <StatusBadge value={p.status_pembayaran} />;
                if (!['Belum Dibayar', 'Terlambat'].includes(r.status_tagihan)) return '—';
                return (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setKirim({ jenis: BAYAR_TAGIHAN, tagihan_id: r.tagihan_id })}>
                    Bayar
                  </button>
                );
              },
            },
          ]}
          rows={tagihan}
          rowKey={(r) => r.tagihan_id}
          emptyTitle="Belum ada tagihan."
          emptyText="Tagihan rutin dimulai pada bulan setelah bulan pertama sewa yang dibayar di awal."
        />
      </Card>

      <div className="two-col">
        <Card title="Status pembayaran terakhir">
          {pembayaran[0] ? (
            <DetailList
              items={[
                ['Untuk', periode(pembayaran[0].tagihan_id)],
                ['Jumlah bayar', rupiah(pembayaran[0].jumlah_bayar)],
                ['Tanggal bayar', tanggal(pembayaran[0].tanggal_bayar)],
                ['Status', <StatusBadge key="s" value={pembayaran[0].status_pembayaran} />],
              ]}
            />
          ) : (
            <EmptyState compact title="Belum ada transaksi." />
          )}
        </Card>
        <Card title="Metode pembayaran">
          {metode.length ? (
            <ul className="method-list">
              {metode.map((m) => (
                <li key={m.metode_id}>
                  <strong>{m.nama_metode}</strong> <span className="muted">{m.jenis_metode}</span>
                  {m.nomor_rekening && <div>{m.nomor_rekening}{m.nama_pemilik && ` a.n. ${m.nama_pemilik}`}</div>}
                  {m.instruksi_pembayaran && <p className="muted">{m.instruksi_pembayaran}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title="Data belum tersedia.">Metode pembayaran ditambahkan oleh admin.</EmptyState>
          )}
        </Card>
      </div>

      <Card title="Riwayat pembayaran">
        <DataTable
          columns={[
            kolom('pembayaran', 'pembayaran_id'),
            { ...kolom('pembayaran', 'tagihan_id'), render: (r) => periode(r.tagihan_id) },
            { ...kolom('pembayaran', 'metode_id'), render: (r) => metode.find((m) => m.metode_id === r.metode_id)?.nama_metode ?? r.metode_id },
            { ...kolom('pembayaran', 'jumlah_bayar'), align: 'right', render: (r) => rupiah(r.jumlah_bayar) },
            { ...kolom('pembayaran', 'tanggal_bayar'), render: (r) => tanggal(r.tanggal_bayar) },
            { ...kolom('pembayaran', 'status_pembayaran'), render: (r) => <StatusBadge value={r.status_pembayaran} /> },
            { ...kolom('pembayaran', 'tanggal_verifikasi'), render: (r) => waktu(r.tanggal_verifikasi) },
          ]}
          rows={pembayaran}
          rowKey={(r) => r.pembayaran_id}
          onRowClick={setDetail}
          emptyTitle="Belum ada transaksi."
          emptyText="Riwayat pembayaran akan ditampilkan setelah tersedia."
        />
      </Card>

      <Modal open={!!kirim} onClose={() => setKirim(null)} title="Kirim Pembayaran">
        {kirim && (
          <div className="stack">
            <div className="tabs tabs-line" role="tablist">
              <button type="button" role="tab" aria-selected={kirim.jenis === BAYAR_TAGIHAN} className={kirim.jenis === BAYAR_TAGIHAN ? 'active' : ''} onClick={() => setKirim({ jenis: BAYAR_TAGIHAN })}>
                Tagihan bulanan
              </button>
              <button type="button" role="tab" aria-selected={kirim.jenis === BAYAR_AWAL} className={kirim.jenis === BAYAR_AWAL ? 'active' : ''} onClick={() => setKirim({ jenis: BAYAR_AWAL })}>
                Pembayaran awal
              </button>
            </div>
            {kirim.jenis === BAYAR_TAGIHAN ? (
              <EntityForm
                key={`t-${kirim.tagihan_id ?? ''}`}
                fields={fieldsTagihan}
                initial={kirim.tagihan_id ? { tagihan_id: kirim.tagihan_id } : undefined}
                submitLabel="Kirim Pembayaran"
                onCancel={() => setKirim(null)}
                onSubmit={kirimTagihan}
              />
            ) : (
              <EntityForm
                key="awal"
                fields={fieldsAwal}
                note={<p className="muted">Pembayaran awal untuk bulan pertama sewa, sebelum mulai menempati kamar. Tidak terhubung dengan tagihan bulanan.</p>}
                submitLabel="Kirim Pembayaran"
                onCancel={() => setKirim(null)}
                onSubmit={(d) => create('pembayaran', d)}
              />
            )}
          </div>
        )}
      </Modal>
      <Modal open={tambahBukti !== null} onClose={() => setTambahBukti(null)} title="Unggah Bukti Pembayaran Tambahan">
        <p className="muted mb-2">
          Satu pembayaran dapat memiliki lebih dari satu bukti; bukti sebelumnya tidak dihapus. Jika pembayaran berstatus Ditolak, unggahan bukti baru membuat
          pembayaran kembali menunggu verifikasi admin.
        </p>
        {tambahBukti !== null && (
          <EntityForm
            key={tambahBukti}
            fields={fieldsBukti}
            initial={tambahBukti ? { pembayaran_id: tambahBukti } : undefined}
            submitLabel="Unggah Bukti"
            onCancel={() => setTambahBukti(null)}
            onSubmit={(d) => create('bukti_pembayaran', d)}
          />
        )}
      </Modal>
      <Modal open={!!detail} onClose={() => setDetail(null)} title="Detail Pembayaran">
        {detail && (
          <div className="stack">
            <DetailPembayaran p={detail} metode={metode} tagihan={tagihan} bukti={bukti.filter((b) => b.pembayaran_id === detail.pembayaran_id)} />
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setTambahBukti(detail.pembayaran_id);
                  setDetail(null);
                }}
              >
                <Upload size={16} /> {detail.status_pembayaran === 'Ditolak' ? 'Unggah Ulang Bukti' : 'Unggah Bukti Tambahan'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function DetailPembayaran({ p, bukti = [], metode = [], tagihan = [] }) {
  const [pratinjau, setPratinjau] = useState(null);
  const lihat = async (id) => {
    try {
      setPratinjau({ id, ...(await bukaBukti(id)) });
    } catch (e) {
      setPratinjau({ id, error: e.message });
    }
  };
  const t = tagihan.find((x) => x.tagihan_id === p.tagihan_id);
  return (
    <div className="stack">
      <DetailList
        items={[
          ['ID pembayaran', p.pembayaran_id],
          ['Booking', p.booking_id],
          ['Untuk', p.tagihan_id ? `Tagihan ${t ? bulan(t.periode_bulan) : `#${p.tagihan_id}`}` : 'Pembayaran awal'],
          ['Metode', metode.find((m) => m.metode_id === p.metode_id)?.nama_metode ?? p.metode_id],
          ['Jumlah bayar', rupiah(p.jumlah_bayar)],
          ['Tanggal bayar', tanggal(p.tanggal_bayar)],
          ['Status', <StatusBadge key="s" value={p.status_pembayaran} />],
          ['Tanggal verifikasi', waktu(p.tanggal_verifikasi)],
        ]}
      />
      <h3 className="card-title">Bukti pembayaran</h3>
      <DataTable
        columns={[
          kolom('bukti_pembayaran', 'bukti_id'),
          { ...kolom('bukti_pembayaran', 'file_bukti'), render: (r) => <button type="button" className="link" onClick={() => lihat(r.bukti_id)}>Lihat file</button> },
          { ...kolom('bukti_pembayaran', 'tanggal_upload'), render: (r) => waktu(r.tanggal_upload) },
          kolom('bukti_pembayaran', 'keterangan'),
        ]}
        rows={bukti}
        rowKey={(r) => r.bukti_id}
        emptyText="Belum ada bukti pembayaran."
      />
      {pratinjau?.error && <p className="field-error">{pratinjau.error}</p>}
      {pratinjau?.url && (
        <div className="stack">
          {pratinjau.jenis.startsWith('image/') ? (
            <img src={pratinjau.url} alt={`Bukti pembayaran ${pratinjau.id}`} style={{ maxWidth: '100%', border: '1px solid var(--border)', borderRadius: 8 }} />
          ) : (
            <object data={pratinjau.url} type={pratinjau.jenis} style={{ width: '100%', height: 420 }} aria-label={`Bukti pembayaran ${pratinjau.id}`} />
          )}
          <a className="link" href={pratinjau.url} target="_blank" rel="noopener noreferrer">Buka di tab baru</a>
        </div>
      )}
    </div>
  );
}

/* ======================= Pengaduan ======================= */
export function PengaduanPenghuni() {
  const rows = useList('pengaduan');
  return (
    <div className="stack">
      <PageHeader title="Pengaduan" description="Sampaikan laporan atau keluhan kepada admin dan pantau status penanganannya." />
      <Card title="Buat pengaduan">
        <EntityForm fields={[kolom('pengaduan', 'isi_pengaduan')]} submitLabel="Kirim Pengaduan" onSubmit={(d) => create('pengaduan', d)} />
      </Card>
      <Card title="Riwayat pengaduan">
        <DataTable
          columns={[
            kolom('pengaduan', 'pengaduan_id'),
            { ...kolom('pengaduan', 'tanggal_pengaduan'), render: (r) => waktu(r.tanggal_pengaduan) },
            kolom('pengaduan', 'isi_pengaduan'),
            { ...kolom('pengaduan', 'status_pengaduan'), render: (r) => <StatusBadge value={r.status_pengaduan} /> },
          ]}
          rows={rows}
          rowKey={(r) => r.pengaduan_id}
          emptyText="Belum ada pengaduan."
        />
      </Card>
    </div>
  );
}

/* ======================= Pengajuan Keluar ======================= */
export function PengajuanKeluarPenghuni() {
  const rows = useList('pengajuan_keluar');
  const booking = useList('booking').filter((b) => b.status_booking === 'Aktif');
  const fields = [
    { ...kolom('pengajuan_keluar', 'booking_id'), choices: booking.map((b) => ({ value: b.booking_id, label: `#${b.booking_id} · Kamar ${b.kode_kamar}` })) },
    { ...kolom('pengajuan_keluar', 'tanggal_pengajuan'), input: 'readonly', display: tanggal(hariIni()) },
    { ...kolom('pengajuan_keluar', 'tanggal_keluar'), required: true, help: 'Tanggal rencana keluar; harus setelah tanggal mulai sewa.' },
    kolom('pengajuan_keluar', 'alasan'),
  ];
  return (
    <div className="stack">
      <PageHeader title="Pengajuan Keluar" description="Ajukan permohonan untuk mengakhiri masa sewa. Admin akan menyetujui atau menolak pengajuan." />
      <Card title="Buat pengajuan keluar">
        <EntityForm
          fields={fields}
          submitLabel="Kirim Pengajuan"
          onSubmit={(d) => create('pengajuan_keluar', { ...d, tanggal_pengajuan: hariIni() })}
          validate={(v) => (v.tanggal_keluar && v.tanggal_keluar < hariIni() ? { tanggal_keluar: 'Tanggal keluar tidak boleh sebelum tanggal pengajuan.' } : {})}
        />
      </Card>
      <Card title="Riwayat pengajuan">
        <DataTable
          columns={[
            kolom('pengajuan_keluar', 'pengajuan_id'),
            kolom('pengajuan_keluar', 'booking_id'),
            { ...kolom('pengajuan_keluar', 'tanggal_pengajuan'), render: (r) => tanggal(r.tanggal_pengajuan) },
            { ...kolom('pengajuan_keluar', 'tanggal_keluar'), render: (r) => tanggal(r.tanggal_keluar) },
            kolom('pengajuan_keluar', 'alasan'),
            { ...kolom('pengajuan_keluar', 'status_verifikasi'), render: (r) => <StatusBadge value={r.status_verifikasi} /> },
          ]}
          rows={rows}
          rowKey={(r) => r.pengajuan_id}
          emptyText="Belum ada pengajuan keluar."
        />
      </Card>
    </div>
  );
}

import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, MessageCircle, Search, Handshake, ClipboardList, UserRound } from 'lucide-react';
import EntityForm from '../../components/EntityForm.jsx';
import OrderButton, { waLink, useWhatsappAdmin } from '../../components/OrderButton.jsx';
import { PageHeader, Card, Notice, StatusBadge, DetailList, EmptyState } from '../../components/ui.jsx';
import { useData } from '../../services/useData.js';
import { kamarLengkap } from '../../services/api.js';
import { kolomList } from '../../data/schema.js';
import { rupiah, labelFasilitas, tanggal } from '../../utils/format.js';

const ALUR = [
  { icon: Search, text: 'Pilih kamar dan periksa informasi kamar.' },
  { icon: MessageCircle, text: 'Kirim pesan Order ke WhatsApp admin.' },
  { icon: Handshake, text: 'Sepakati booking bersama admin melalui WhatsApp.' },
  { icon: ClipboardList, text: 'Admin mencatat data penghuni dan booking ke sistem.' },
  { icon: UserRound, text: 'Masuk sebagai penghuni untuk melihat sewa dan pembayaran.' },
];

export default function Pemesanan() {
  const [params, setParams] = useSearchParams();
  const { data } = useData(kamarLengkap);
  const kamar = data || [];
  const kode = params.get('kamar') || '';
  const dipilih = kamar.find((k) => k.kode_kamar === kode);
  const [pesan, setPesan] = useState('');
  const nomorWa = useWhatsappAdmin();

  // Field mengikuti atribut PENGHUNI dan BOOKING pada laporan.
  const fields = [
    ...kolomList('penghuni', ['nama_penghuni', 'no_telepon'], {
      nama_penghuni: { label: 'Nama lengkap', placeholder: 'Nama lengkap sesuai identitas' },
      no_telepon: { input: 'tel', pattern: '^[0-9+ -]{8,20}$', patternMsg: 'No. telepon hanya berisi angka, spasi, +, atau - (8–20 karakter).', placeholder: 'Nomor WhatsApp aktif' },
    }),
    ...kolomList('booking', ['kode_kamar', 'tanggal_mulai', 'tanggal_selesai'], {
      kode_kamar: {
        label: 'Kamar',
        choices: kamar.map((k) => ({ value: k.kode_kamar, label: `${k.kode_kamar} — ${k.nama_tipe} (${rupiah(k.harga_sewa)}/bulan)` })),
        full: true,
      },
      tanggal_mulai: { label: 'Rencana tanggal mulai' },
      tanggal_selesai: { label: 'Rencana tanggal selesai', help: 'Opsional.' },
    }),
  ];

  const kirim = async (d) => {
    const k = kamar.find((x) => x.kode_kamar === d.kode_kamar);
    const teks =
      `Halo Admin OMI Cozy Kost, saya ingin memesan kamar.\n` +
      `Nama: ${d.nama_penghuni}\nNo. telepon: ${d.no_telepon}\n` +
      `Kamar: ${d.kode_kamar} (${k?.nama_tipe})\n` +
      `Rencana sewa: mulai ${tanggal(d.tanggal_mulai)}${d.tanggal_selesai ? ` s.d. ${tanggal(d.tanggal_selesai)}` : ''}`;
    setPesan(teks);
    const href = waLink(teks, nomorWa);
    if (href) {
      window.open(href, '_blank', 'noopener');
      return { status: { tone: 'success', text: 'WhatsApp admin dibuka di tab baru.' } };
    }
    return {
      status: {
        tone: 'info',
        title: 'Pesan siap dikirim',
        text: 'Nomor WhatsApp admin belum tercatat di database, sehingga pesan belum dapat dikirim. Data ini tidak disimpan oleh website.',
      },
    };
  };

  return (
    <div className="container section">
      <PageHeader
        eyebrow="Pemesanan"
        title="Pemesanan Kamar"
        description="Pemesanan dilakukan melalui WhatsApp admin. Setelah kesepakatan tercapai, admin akan mencatat data penghuni dan booking ke dalam sistem."
      />

      <ol className="flow">
        {ALUR.map((a, i) => (
          <li key={i}><span className="step-num">{i + 1}</span><a.icon size={18} aria-hidden="true" /> {a.text}</li>
        ))}
      </ol>

      <div className="detail-grid mt-3">
        <Card title="Form pemesanan">
          <p className="muted mb-2">
            Isian ini digunakan untuk menyusun pesan Order ke WhatsApp admin. Website tidak menyimpan data pemesanan;
            data booking dicatat oleh admin setelah kesepakatan.
          </p>
          <EntityForm
            key={kamar.length + kode}
            fields={fields}
            initial={{ kode_kamar: kode }}
            submitLabel="Kirim ke WhatsApp Admin"
            onSubmit={kirim}
            validate={(v) =>
              v.tanggal_mulai && v.tanggal_selesai && v.tanggal_selesai <= v.tanggal_mulai
                ? { tanggal_selesai: 'Tanggal selesai harus setelah tanggal mulai.' }
                : {}
            }
          />
          {pesan && <blockquote className="quote mt-2">{pesan}</blockquote>}
        </Card>

        <aside className="stack">
          <Card title="Kamar yang dipilih">
            <label className="field">
              <span className="label">Pilih kamar</span>
              <select className="input" value={kode} onChange={(e) => setParams(e.target.value ? { kamar: e.target.value } : {}, { replace: true })}>
                <option value="">Pilih kamar</option>
                {kamar.map((k) => <option key={k.kode_kamar} value={k.kode_kamar}>{k.kode_kamar} — {k.nama_tipe}</option>)}
              </select>
            </label>
            {dipilih ? (
              <>
                <DetailList
                  items={[
                    ['Kode kamar', dipilih.kode_kamar],
                    ['Tipe kamar', dipilih.nama_tipe],
                    ['Harga sewa', `${rupiah(dipilih.harga_sewa)} / bulan`],
                    ['Status ketersediaan', <StatusBadge key="s" value={dipilih.status_kamar} />],
                  ]}
                />
                <ul className="list-check">
                  {dipilih.fasilitas.map((f) => <li key={f.fasilitas_id}><Check size={16} aria-hidden="true" /> {labelFasilitas(f)}</li>)}
                </ul>
                <div className="stack-sm">
                  <OrderButton kamar={dipilih} label="Order Kamar Ini" full />
                  <Link to={`/kamar/${dipilih.kode_kamar}`} className="btn btn-outline btn-block">Lihat Detail Kamar</Link>
                </div>
              </>
            ) : (
              <EmptyState compact title="Belum ada kamar yang dipilih.">
                Pilih kamar di atas atau dari <Link to="/kamar" className="link">daftar kamar</Link>.
              </EmptyState>
            )}
          </Card>
          <Card title="Status pemesanan">
            <Notice>
              Status booking (Dipesan, Aktif, Selesai, Dibatalkan) dapat dilihat penghuni setelah admin mencatat booking dan
              penghuni <Link to="/masuk" className="link">masuk</Link> ke portal penghuni.
            </Notice>
          </Card>
        </aside>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { PageHeader, Modal, IntegrasiNotice } from './ui.jsx';
import DataTable from './DataTable.jsx';
import EntityForm from './EntityForm.jsx';
import { SCHEMA } from '../data/schema.js';
import { create } from '../services/api.js';

/**
 * Halaman pengelolaan satu tabel database (dipakai dashboard admin & penghuni).
 *
 *  tabel        : nama tabel di schema
 *  rows         : data (dari services/api.js)
 *  columns      : kolom tabel
 *  searchKeys   : atribut yang dicari oleh kotak pencarian
 *  statusKey    : atribut status untuk filter
 *  statusOptions: nilai status (CHECK IN ...)
 *  formFields   : field form tambah data (null = tanpa tombol tambah)
 *  renderDetail : (row, close) => isi modal detail
 */
export default function ResourcePage({
  title, description, tabel, rows = [], columns, searchKeys = [], statusKey, statusOptions,
  formFields, formTitle, addLabel = 'Tambah', formValidate, formNote, renderDetail, extra, emptyText, integrasiText,
}) {
  const [q, setQ] = useState('');
  const [st, setSt] = useState('');
  const [adding, setAdding] = useState(false);
  const [detail, setDetail] = useState(null);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter(
      (r) => (!s || searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(s))) && (!st || String(r[statusKey]) === st)
    );
  }, [rows, q, st, searchKeys, statusKey]);

  const adaFilter = q || st;

  return (
    <div className="stack">
      <PageHeader
        title={title}
        description={description}
        actions={
          formFields && (
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              <Plus size={16} /> {addLabel}
            </button>
          )
        }
      />
      <IntegrasiNotice>{integrasiText}</IntegrasiNotice>

      {(searchKeys.length > 0 || statusOptions) && (
        <div className="toolbar" role="search">
          {searchKeys.length > 0 && (
            <label className="search">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only">Cari</span>
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Cari ${searchKeys.map((k) => k.replace(/_/g, ' ')).join(' / ')}`} />
            </label>
          )}
          {statusOptions && (
            <label className="select-inline">
              <span className="sr-only">Filter status</span>
              <select className="input" value={st} onChange={(e) => setSt(e.target.value)}>
                <option value="">Semua status</option>
                {statusOptions.map((o) => (
                  <option key={String(o.value ?? o)} value={String(o.value ?? o)}>{o.label ?? o}</option>
                ))}
              </select>
            </label>
          )}
          <span className="toolbar-count">{filtered.length} data</span>
        </div>
      )}

      {extra}

      <DataTable
        caption={`Tabel ${SCHEMA[tabel].label}`}
        columns={columns}
        rows={filtered}
        rowKey={(r) => SCHEMA[tabel].pk.map((k) => r[k]).join('-')}
        onRowClick={renderDetail ? setDetail : undefined}
        emptyTitle={adaFilter && rows.length ? 'Tidak ada data yang cocok.' : 'Belum ada data.'}
        emptyText={adaFilter && rows.length ? 'Ubah kata kunci atau filter.' : emptyText}
      />

      {formFields && (
        <Modal open={adding} onClose={() => setAdding(false)} title={formTitle || (addLabel === 'Tambah' ? `Tambah ${SCHEMA[tabel].label}` : addLabel)}>
          <EntityForm fields={formFields} validate={formValidate} note={formNote} onSubmit={(d) => create(tabel, d)} onCancel={() => setAdding(false)} />
        </Modal>
      )}
      {renderDetail && (
        <Modal open={!!detail} onClose={() => setDetail(null)} title={`Detail ${SCHEMA[tabel].label}`}>
          {detail && renderDetail(detail, () => setDetail(null))}
        </Modal>
      )}
    </div>
  );
}

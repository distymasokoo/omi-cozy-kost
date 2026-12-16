import { EmptyState } from './ui.jsx';

/**
 * Tabel data reusable. Kolom mengikuti atribut database.
 * columns: [{ name, label, render?(row), align? }]
 */
export default function DataTable({ columns, rows = [], rowKey, onRowClick, emptyTitle = 'Belum ada data.', emptyText, caption }) {
  return (
    <div className="table-wrap">
      <table className="table">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.name} scope="col" className={c.align === 'right' ? 'ta-right' : ''}>
                {c.label}
                {c.showName !== false && <span className="th-attr">{c.name}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="table-empty">
                <EmptyState compact title={emptyTitle}>
                  {emptyText ?? 'Data akan ditampilkan setelah tersedia.'}
                </EmptyState>
              </td>
            </tr>
          ) : (
            rows.map((r, i) => (
              <tr
                key={rowKey ? rowKey(r) : i}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={onRowClick ? 'row-click' : ''}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(r) : undefined}
              >
                {columns.map((c) => (
                  <td key={c.name} data-label={c.label} className={c.align === 'right' ? 'ta-right' : ''}>
                    {c.render ? c.render(r) : r[c.name] ?? '—'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

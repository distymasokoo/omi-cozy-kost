import { useState } from 'react';
import { Notice } from './ui.jsx';
import { MenungguIntegrasiError } from '../services/api.js';

/**
 * Form reusable yang dibangun dari definisi kolom di data/schema.js.
 *
 * Properti tambahan per field (opsional):
 *   choices   : [{ value, label }] untuk foreign key / pilihan dinamis
 *   input     : 'file' | 'tel' | 'checklist' | 'readonly'
 *   accept    : tipe file untuk input file
 *   help      : teks bantuan
 *   full      : field memenuhi lebar form
 *   validate  : (value, values) => pesan error | undefined
 *   display   : teks yang ditampilkan untuk input readonly
 */
export function validateField(f, v, values) {
  const kosong = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0) || (f.input === 'file' && !v);
  if (f.required && kosong && f.input !== 'checklist' && f.input !== 'readonly') return `${f.label} wajib diisi.`;
  if (kosong) return f.validate?.(v, values);
  if ((f.type === 'varchar' || f.type === 'char') && f.max && String(v).length > f.max)
    return `${f.label} maksimal ${f.max} karakter.`;
  if (f.pattern && !new RegExp(f.pattern).test(String(v))) return f.patternMsg || `Format ${f.label} tidak valid.`;
  if (f.type === 'numeric') {
    const n = Number(v);
    if (Number.isNaN(n)) return `${f.label} harus berupa angka.`;
    if (f.min !== undefined && n < f.min) return `${f.label} tidak boleh kurang dari ${f.min}.`;
    if (f.minExclusive !== undefined && n <= f.minExclusive) return `${f.label} harus lebih dari ${f.minExclusive}.`;
  }
  if (f.options && f.type !== 'boolean' && !f.options.includes(v)) return `${f.label} tidak valid.`;
  if (f.choices && f.input !== 'checklist' && !f.choices.some((c) => String(c.value) === String(v))) return `${f.label} tidak valid.`;
  return f.validate?.(v, values);
}

function initialValues(fields, initial) {
  const out = {};
  for (const f of fields) {
    // Pada form ubah, nilai kosong dari data tetap kosong (tidak diisi default)
    if (initial && f.name in initial && f.input !== 'checklist') out[f.name] = initial[f.name] ?? '';
    else if (initial && f.name in initial) out[f.name] = initial[f.name] ?? [];
    else if (f.input === 'checklist') out[f.name] = [];
    else if (f.default !== undefined && f.default !== 'CURRENT_TIMESTAMP') out[f.name] = f.default;
    else out[f.name] = '';
  }
  return out;
}

export default function EntityForm({ fields, initial, onSubmit, submitLabel = 'Simpan', onCancel, validate, note }) {
  const [values, setValues] = useState(() => initialValues(fields, initial));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (name, v) => {
    setValues((s) => ({ ...s, [name]: v }));
    setErrors((e) => ({ ...e, [name]: undefined }));
    setStatus(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    for (const f of fields) {
      const m = validateField(f, values[f.name], values);
      if (m) errs[f.name] = m;
    }
    Object.assign(errs, validate?.(values) || {});
    Object.keys(errs).forEach((k) => errs[k] === undefined && delete errs[k]);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setStatus({ tone: 'warning', text: 'Periksa kembali isian yang ditandai.' });
      return;
    }
    // Konversi tipe sesuai kolom database
    const payload = {};
    for (const f of fields) {
      let v = values[f.name];
      if (f.input === 'readonly') continue;
      if (v === '') v = null;
      else if (Array.isArray(v)) v = v.map(Number);
      else if (f.type === 'boolean') v = v === true || v === 'true';
      else if (f.type === 'numeric' || f.type === 'int') v = v === null ? null : Number(v);
      payload[f.name] = v;
    }
    setBusy(true);
    try {
      const hasil = await onSubmit(payload);
      setStatus(hasil?.status || { tone: 'success', text: 'Data berhasil disimpan.' });
    } catch (err) {
      if (err instanceof MenungguIntegrasiError) {
        setStatus({ tone: 'info', title: 'Data valid', text: err.message + ' Tidak ada data yang disimpan.' });
      } else {
        setStatus({ tone: 'warning', text: err.message });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      {note}
      <div className="form-grid">
        {fields.map((f) => (
          <Field key={f.name} f={f} value={values[f.name]} error={errors[f.name]} onChange={(v) => set(f.name, v)} />
        ))}
      </div>
      {status && (
        <Notice tone={status.tone} title={status.title}>
          {status.text}
        </Notice>
      )}
      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-outline" onClick={onCancel}>
            Batal
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Memproses…' : submitLabel}
        </button>
      </div>
    </form>
  );
}

function Field({ f, value, error, onChange }) {
  const id = `f-${f.name}`;
  const desc = error ? `${id}-err` : f.help ? `${id}-help` : undefined;
  const common = { id, name: f.name, 'aria-invalid': !!error, 'aria-describedby': desc };
  let control;

  if (f.input === 'readonly') {
    control = <div className="input input-readonly" id={id}>{f.display ?? value ?? '—'}</div>;
  } else if (f.input === 'checklist') {
    control = f.choices?.length ? (
      <div className="checklist" role="group" aria-labelledby={`${id}-lbl`}>
        {f.choices.map((c) => {
          const on = value.map(String).includes(String(c.value));
          return (
            <label key={c.value} className="check">
              <input type="checkbox" checked={on} onChange={() => onChange(on ? value.filter((x) => String(x) !== String(c.value)) : [...value, c.value])} />
              {c.label}
            </label>
          );
        })}
      </div>
    ) : (
      <div className="input input-readonly">Belum ada data.</div>
    );
  } else if (f.input === 'file') {
    control = <input {...common} type="file" className="input" accept={f.accept} onChange={(e) => onChange(e.target.files?.[0] || null)} />;
  } else if (f.type === 'boolean') {
    control = (
      <select {...common} className="input" value={String(value)} onChange={(e) => onChange(e.target.value === 'true')}>
        <option value="true">Aktif</option>
        <option value="false">Nonaktif</option>
      </select>
    );
  } else if (f.options || f.choices) {
    const opts = f.choices || f.options.map((o) => ({ value: o, label: o }));
    const kosong = opts.length === 0;
    control = (
      <select {...common} className="input" value={value} disabled={kosong} onChange={(e) => onChange(e.target.value)}>
        <option value="">{kosong ? 'Belum ada data' : `Pilih ${f.label.toLowerCase()}`}</option>
        {opts.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    );
  } else if (f.type === 'text') {
    control = <textarea {...common} className="input" rows={3} value={value} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />;
  } else {
    const type =
      f.type === 'date' ? 'date' : f.type === 'timestamp' ? 'datetime-local' : f.type === 'numeric' ? 'number' : f.input === 'tel' ? 'tel' : 'text';
    control = (
      <input
        {...common}
        type={type}
        className="input"
        value={value}
        placeholder={f.placeholder}
        maxLength={f.max}
        min={f.type === 'numeric' ? f.min ?? f.minExclusive : undefined}
        step={f.type === 'numeric' ? 'any' : undefined}
        inputMode={f.input === 'tel' ? 'tel' : f.type === 'numeric' ? 'decimal' : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  return (
    <div className={`field ${f.full || f.type === 'text' || f.input === 'checklist' ? 'field-full' : ''}`}>
      <label htmlFor={id} id={`${id}-lbl`} className="label">
        {f.label} {f.required && f.input !== 'readonly' && <span className="req" aria-hidden="true">*</span>}
        <span className="label-attr">{f.name}</span>
      </label>
      {control}
      {error ? (
        <p className="field-error" id={`${id}-err`}>{error}</p>
      ) : (
        f.help && <p className="field-help" id={`${id}-help`}>{f.help}</p>
      )}
    </div>
  );
}

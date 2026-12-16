import { useEffect, useState } from 'react';
import { onDataBerubah, onSesiBerubah, sesi } from './api.js';

/** Memuat data async dari services/api.js; dimuat ulang otomatis setelah ada perubahan data. */
export function useData(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [versi, setVersi] = useState(0);
  useEffect(() => onDataBerubah(() => setVersi((v) => v + 1)), []);
  useEffect(() => {
    let aktif = true;
    setState((s) => ({ ...s, loading: true }));
    loader()
      .then((data) => aktif && setState({ data, loading: false, error: null }))
      .catch((error) => aktif && setState({ data: null, loading: false, error }));
    return () => {
      aktif = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, versi]);
  return state;
}

/** Sesi login saat ini ({ token, peran, user } atau null). */
export function useSesi() {
  const [s, setS] = useState(sesi);
  useEffect(() => onSesiBerubah(() => setS(sesi())), []);
  return s;
}

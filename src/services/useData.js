import { useEffect, useState } from 'react';

/** Hook sederhana untuk memuat data async dari services/api.js. */
export function useData(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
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
  }, deps);
  return state;
}

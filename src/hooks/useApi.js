import { useCallback, useEffect, useRef, useState } from 'react';

// Loads data from the API and tracks loading and error state.
//   const { data, meta, loading, error, reload } = useApi(() => complaintApi.list(filters), [filters]);
export default function useApi(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: null });
  const latest = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      const call = ++latest.current;
      if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const res = await fetcher();
        // Ignore answers to older requests (e.g. the user typed again)
        if (call === latest.current) setState({ data: res.data, meta: res.meta || null, loading: false, error: null });
      } catch (err) {
        if (call === latest.current) setState((s) => ({ ...s, loading: false, error: err }));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps
  );

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load, setData: (fn) => setState((s) => ({ ...s, data: fn(s.data) })) };
}

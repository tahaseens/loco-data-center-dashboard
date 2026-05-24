/**
 * hooks/useApi.js
 *
 * Generic fetch hook for the FastAPI backend.
 * Returns { data, loading, error } for any endpoint.
 *
 * Usage:
 *   const { data: permits, loading, error } = useApi('/api/permits');
 */

import { useState, useEffect } from 'react';

export function useApi(endpoint) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    if (!endpoint) return;
    let cancelled = false;

    setLoading(true);
    setError(null);

    fetch(endpoint)
      .then(res => {
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        return res.json();
      })
      .then(json => { if (!cancelled) { setData(json); setLoading(false); } })
      .catch(err => { if (!cancelled) { setError(err.message); setLoading(false); } });

    return () => { cancelled = true; };
  }, [endpoint]);

  return { data, loading, error };
}

/**
 * useSummary:convenience hook for the /api/summary endpoint.
 * Used by the header stat cards.
 */
export function useSummary() {
  return useApi('/api/summary');
}

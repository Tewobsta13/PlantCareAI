import { useEffect, useState } from 'react';
import { fetchBackendHealth } from '../services/analysisService';
import { IS_LIVE } from '../services/analysisConfig';

/** Live mode only: pings GET /health once. status: 'off' (mock) | 'checking' | 'ok' | 'down'. */
export default function useBackendHealth() {
  const [state, setState] = useState({ status: IS_LIVE ? 'checking' : 'off', classes: null });
  useEffect(() => {
    if (!IS_LIVE) return undefined;
    const c = new AbortController();
    fetchBackendHealth({ signal: c.signal })
      .then((h) => setState({ status: h?.model_loaded ? 'ok' : 'down', classes: h?.num_classes ?? null }))
      .catch((e) => {
        if (e?.name !== 'AbortError') setState({ status: 'down', classes: null });
      });
    return () => c.abort();
  }, []);
  return state;
}

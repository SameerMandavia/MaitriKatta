import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

/** Asks the server to price `request`, again whenever its contents change. The last quote stays while loading. */
export function useQuote(request) {
  const [state, setState] = useState({ quote: null, error: null, loading: true });
  const [attempt, setAttempt] = useState(0);
  const body = JSON.stringify(request);

  useEffect(() => {
    const controller = new AbortController();
    setState((old) => ({ ...old, error: null, loading: true }));
    api
      .post('/api/checkout/quote', JSON.parse(body), { signal: controller.signal })
      .then((quote) => setState({ quote, error: null, loading: false }))
      .catch((error) => {
        if (!controller.signal.aborted) setState((old) => ({ ...old, error, loading: false }));
      });
    return () => controller.abort();
  }, [body, attempt]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, refresh };
}

import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

/**
 * Asks the server to price `request`, again whenever its contents change. The last quote stays while loading. Without a
 * request there is no quote.
 */
export function useQuote(request, url = '/api/checkout/quote') {
  const [state, setState] = useState({ quote: null, error: null, loading: Boolean(request) });
  const [attempt, setAttempt] = useState(0);
  const body = JSON.stringify(request);

  useEffect(() => {
    if (body === 'null') {
      setState({ quote: null, error: null, loading: false });
      return undefined;
    }
    const controller = new AbortController();
    setState((old) => ({ ...old, error: null, loading: true }));
    api
      .post(url, JSON.parse(body), { signal: controller.signal })
      .then((quote) => setState({ quote, error: null, loading: false }))
      .catch((error) => {
        if (!controller.signal.aborted) setState((old) => ({ ...old, error, loading: false }));
      });
    return () => controller.abort();
  }, [body, url, attempt]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, refresh };
}

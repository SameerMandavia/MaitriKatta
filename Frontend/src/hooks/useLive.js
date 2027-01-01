import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const EVERY_MS = 15_000;
const never = () => false;

/**
 * Loads `path` and keeps it fresh. Does nothing while it is null. After a failed refresh the last data stays, next to the error.
 * `load` must be a function that does not change between renders. Refreshing stops once `isFinal(data)` says that nothing will change any more, or when there is no such thing.
 */
export function useLive(path, isFinal = never, load = api.get) {
  const { sessionEnded } = useAuth();
  const [state, setState] = useState({ path, data: null, error: null });
  const isFinalRef = useRef(isFinal);

  const refresh = useCallback(
    (options) =>
      path === null ? Promise.resolve(true) : load(path, options).then(
        (data) => {
          if (options?.signal?.aborted) return true;
          if (!data) return false; // the connection broke off in the middle of the answer: the next round gets it
          setState({ path, data, error: null });
          return isFinalRef.current(data);
        },
        (error) => {
          if (options?.signal?.aborted) return true;
          if (error.status === 401) sessionEnded();
          else setState((old) => ({ path, data: old.path === path ? old.data : null, error }));
          return error.status === 404;
        },
      ),
    [path, load, sessionEnded],
  );

  useEffect(() => {
    const controller = new AbortController();
    const stop = () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
    const update = async () => {
      if (await refresh({ signal: controller.signal })) stop();
    };
    // Phones pause timers in the background, so catch up at once when the page is looked at again
    const onVisible = () => {
      if (!document.hidden) update();
    };
    const timer = setInterval(update, EVERY_MS);
    document.addEventListener('visibilitychange', onVisible);
    update();
    return stop;
  }, [refresh]);

  // Data of another path is never shown
  const current = state.path === path ? state : { data: null, error: null };
  return { data: current.data, error: current.error, loading: path !== null && !current.data && !current.error, refresh };
}

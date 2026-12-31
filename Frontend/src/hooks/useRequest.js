import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Sends one request at a time and keeps what went wrong. `run` returns whether it worked. A form passes its
 * `showErrors`, which gets the errors of single fields and returns whether there was none it could show.
 */
export function useRequest(showErrors) {
  const { sessionEnded } = useAuth();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const run = async (request) => {
    if (busy) return false;
    setBusy(true);
    setFailure(null);
    try {
      await request();
      return true;
    } catch (error) {
      if (error.status === 401) sessionEnded();
      else if (!showErrors) setFailure(Object.values(error.fieldErrors ?? {})[0] ?? error.message);
      else if (showErrors(error.fieldErrors)) setFailure(error.message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, failure, run };
}

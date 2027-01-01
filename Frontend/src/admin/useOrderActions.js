import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

/** Changes an order, one request at a time. `onDone` runs after success and failure alike, to reload. */
export function useOrderActions(orderNumber, onDone) {
  const { sessionEnded } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const url = `/api/admin/orders/${encodeURIComponent(orderNumber)}`;

  const run = async (request) => {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      await request();
      return true;
    } catch (failure) {
      if (failure.status === 401) sessionEnded();
      else setError(Object.values(failure.fieldErrors ?? {})[0] ?? failure.message);
      return false;
    } finally {
      await onDone();
      setBusy(false);
    }
  };

  return {
    url,
    busy,
    error,
    moveTo: (status, cashCollected = false) => run(() => api.patch(`${url}/status`, { status, cashCollected })),
    setCash: (collected) => run(() => api.put(`${url}/cash`, { collected })),
    undo: (status) => run(() => api.post(`${url}/undo`, { status })),
    cancel: (reason, returnToStock) => run(() => api.post(`${url}/cancel`, { reason, returnToStock })),
  };
}

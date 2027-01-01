import { createContext, useContext, useEffect, useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import { useLastData } from '../hooks/useLastData.js';
import { api } from '../lib/api.js';

const SiteContext = createContext(null);
const STATUS_REFRESH_MS = 60_000;

/** Site-wide data: admin-managed settings, and whether the restaurant is open right now. */
export function SiteProvider({ children }) {
  const settings = useApi('/api/settings');
  const last = useLastData(settings.data); // stays while changed settings are loaded again
  const [status, setStatus] = useState(null);

  const closed = Boolean(last?.websiteClosed);
  useEffect(() => {
    // The badge is a nicety: when a check fails it disappears rather than showing something stale
    const refresh = () => api.get('/api/restaurant/status').then(setStatus, () => setStatus(null));
    refresh();
    const timer = setInterval(refresh, STATUS_REFRESH_MS);
    return () => clearInterval(timer);
  }, [closed]); // staff closed or opened the website: the badge follows at once

  return (
    <SiteContext value={{ settings: last, closed: (status ?? last)?.websiteClosed ?? false, error: settings.error, retry: settings.retry, status, setStatus }}>
      {children}
    </SiteContext>
  );
}

/**
 * `settings` is null while loading and after an error; `status` is null when unknown. `closed` is whether customers only see that the
 * restaurant will be back. `setStatus` is for the pause button.
 */
export function useSite() {
  return useContext(SiteContext);
}

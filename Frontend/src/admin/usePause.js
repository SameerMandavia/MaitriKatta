import { useSite } from '../context/SiteContext.jsx';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';

const PATH = '/api/admin/ordering-pause';

/** Stops new orders and starts them again. Both resolve with whether it worked. */
export function usePause() {
  const { status, setStatus } = useSite();
  const { busy, failure, run } = useRequest();
  const send = (request) => run(async () => setStatus(await request()));
  return { status, busy, failure, pause: (length) => send(() => api.put(PATH, { length })), resume: () => send(() => api.delete(PATH)) };
}

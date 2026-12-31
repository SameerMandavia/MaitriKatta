import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useLastData } from '../hooks/useLastData.js';
import { formatStamp } from '../lib/format.js';
import Pages from './Pages.jsx';
import { REASONS } from './stock.js';

/** Every change of stock, newest first: of one dish, or of all when there is no `dishId`. */
export default function StockHistory({ dishId, reason }) {
  const { sessionEnded } = useAuth();
  const [page, setPage] = useState(0);
  const query = new URLSearchParams({ page, size: dishId ? 10 : 25 });
  if (dishId) query.set('dishId', dishId);
  if (reason) query.set('reason', reason);
  const { data: fresh, error, loading, retry } = useApi(`/api/admin/stock-movements?${query}`);
  const data = useLastData(fresh);
  useEffect(() => {
    if (error?.status === 401) sessionEnded();
  }, [error, sessionEnded]);

  if (error) return <ErrorNotice message={error.message} onRetry={retry} />;
  if (!data) return <div aria-busy="true" aria-label="Loading" className="h-64 animate-pulse rounded-[2rem] bg-turmeric-soft" />;
  if (data.totalItems === 0) return <p>No changes yet.</p>;
  return (
    <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
      <ul aria-label="Stock changes" className="divide-y divide-maroon-deep/12">
        {data.items.map((entry) => (
          <li key={entry.id} className="flex items-center gap-4 py-2.5">
            <strong className={`w-16 shrink-0 rounded-full py-0.5 text-center font-display text-xl leading-tight font-extrabold ${entry.quantityChange > 0 ? 'bg-leaf text-cream' : 'bg-rose text-wine'}`}>
              {entry.quantityChange > 0 ? '+' : '−'}{Math.abs(entry.quantityChange)}
            </strong>
            <div className="min-w-0 flex-1 leading-snug">
              <p className="font-semibold break-words">
                {!dishId && <><Link to={`/admin/menu/${entry.dishId}`} className="underline underline-offset-4">{entry.dishName}</Link>, </>}
                {REASONS[entry.reason]}{entry.note && entry.reason !== 'INITIAL' && `: ${entry.note}`}
              </p>
              <p className="text-base">{formatStamp(entry.createdAt)}{entry.changedBy && ` by ${entry.changedBy}`}</p>
            </div>
            <p className="shrink-0 text-right leading-snug"><strong className="font-display text-xl">{entry.quantityAfter}</strong> left</p>
          </li>
        ))}
      </ul>
      <Pages data={data} noun="change" onChange={setPage} />
    </div>
  );
}

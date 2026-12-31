import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Pager from '../components/Pager.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { formatStamp } from '../lib/format.js';
import { REASONS } from './stock.js';

/** Every change of stock, newest first: of one dish, or of all when there is no `dishId`. */
export default function StockHistory({ dishId, reason }) {
  const { sessionEnded } = useAuth();
  const [page, setPage] = useState(0);
  const query = new URLSearchParams({ page, size: dishId ? 10 : 25 });
  if (dishId) query.set('dishId', dishId);
  if (reason) query.set('reason', reason);
  const { data, error, loading, retry } = useApi(`/api/admin/stock-movements?${query}`);
  useEffect(() => {
    if (error?.status === 401) sessionEnded();
  }, [error, sessionEnded]);

  if (error) return <ErrorNotice message={error.message} onRetry={retry} />;
  if (loading) return <div aria-busy="true" aria-label="Loading" className="h-64 animate-pulse rounded-[2rem] bg-turmeric-soft" />;
  if (data.items.length === 0) return <p>No changes yet.</p>;
  return (
    <>
      <ul aria-label="Stock changes" className="divide-y-3 divide-dashed divide-maroon-deep/20">
        {data.items.map((entry) => (
          <li key={entry.id} className="flex items-center gap-4 py-2.5">
            <strong className={`w-20 shrink-0 rounded-full py-1 text-center font-display text-2xl leading-tight font-extrabold ${entry.quantityChange > 0 ? 'bg-leaf text-cream' : 'bg-rose text-[#5a0c26]'}`}>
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
      {data.totalPages > 1 && <Pager page={page} data={data} noun="change" onChange={setPage} />}
    </>
  );
}

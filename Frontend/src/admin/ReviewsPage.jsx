import { Check, EyeOff, House } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { Stars } from '../components/Stars.jsx';
import { useLastData } from '../hooks/useLastData.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatStamp } from '../lib/format.js';
import { CARD, LINK, OUTLINE } from './buttons.js';
import Pages from '../components/Pages.jsx';
import { Failure, Loading } from './parts.jsx';
import Pills from './Pills.jsx';
import { ReviewTabs } from './Tabs.jsx';
import Top from './Top.jsx';

const FILTERS = [['PENDING', 'New'], ['APPROVED', 'On the homepage'], ['HIDDEN', 'Private'], ['', 'All']];
const EMPTY = { PENDING: 'You have read every review.', APPROVED: 'No review is on the homepage.', HIDDEN: 'No private reviews.', '': 'No reviews yet. Customers can rate an order once it is delivered.' };

function ReviewCard({ review, refresh }) {
  const { busy, failure, run } = useRequest();
  const setStatus = async (status) => {
    await run(() => api.put(`/api/admin/reviews/${review.id}/status`, { status, updatedAt: review.updatedAt }));
    await refresh(); // after a refusal too, because the customer may have changed the words
  };
  return (
    <li className={`${CARD} flex flex-col p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <span className={review.rating >= 4 ? 'text-leaf' : review.rating < 3 ? 'text-chilli' : ''}><Stars rating={review.rating} /></span>
        <p className="text-base text-ink-soft">{formatStamp(review.updatedAt)}</p>
      </div>
      {review.comment ? (
        <p className="mt-2 text-xl leading-snug break-words whitespace-pre-line">“{review.comment}”</p>
      ) : (
        <p className="mt-2 text-ink-soft">Stars only, no words.</p>
      )}
      <p className="mt-2 mb-3 leading-snug">
        <span className="font-bold">{review.customerName}</span>, <Link to={`/admin/orders/${review.orderNumber}`} className="underline underline-offset-4">order {review.orderNumber}</Link>
      </p>
      <Failure>{failure}</Failure>
      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1">
        {review.status !== 'APPROVED' && review.comment && (
          <button type="button" aria-disabled={busy} onClick={() => setStatus('APPROVED')} className={OUTLINE}><House aria-hidden="true" className="size-5 shrink-0" /> Show on homepage</button>
        )}
        {review.status !== 'HIDDEN' && (
          <button type="button" aria-disabled={busy} onClick={() => setStatus('HIDDEN')} className={review.comment ? LINK : OUTLINE}>
            {review.comment ? <EyeOff aria-hidden="true" className="size-5 shrink-0" /> : <Check aria-hidden="true" className="size-5 shrink-0" />}
            {review.status === 'APPROVED' ? 'Take off the homepage' : review.comment ? 'Keep it private' : 'Mark as read'}
          </button>
        )}
      </div>
    </li>
  );
}

function headline(summary) {
  if (!summary) return 'Reviews';
  if (summary.pending) return `${summary.pending} new ${summary.pending === 1 ? 'review' : 'reviews'}`;
  return summary.total ? 'No new reviews' : 'No reviews yet';
}

export default function ReviewsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'PENDING';
  const [page, setPage] = useState(0);
  const summary = useLive('/api/admin/reviews/summary');
  const { data: fresh, error, loading, refresh } = useLive(`/api/admin/reviews?size=12&page=${page}${status && `&status=${status}`}`);
  const data = useLastData(fresh);
  const { refresh: refreshSummary } = summary;
  const refreshAll = useCallback(() => Promise.all([refresh(), refreshSummary()]), [refresh, refreshSummary]);

  return (
    <>
      <PageMeta title="Reviews" description="What customers say." />
      <Top
        title={headline(summary.data)}
        text={summary.data?.total > 0 && <><strong>{summary.data.averageRating.toFixed(1)}</strong> out of 5 stars, from {summary.data.total} {summary.data.total === 1 ? 'review' : 'reviews'}</>}
      >
        <ReviewTabs />
        <div className={`${CARD} mb-5 grid gap-3 p-5`}>
          <Pills label="Reviews" options={FILTERS} value={status} onChange={(next) => { setPage(0); setParams({ status: next }, { replace: true }); }} />
          {status === 'PENDING' && <p className="leading-snug text-ink-soft">Nobody but you sees a review until you show it on the homepage. It then appears with the customer’s first name only.</p>}
        </div>
        {error && <div className="mb-6"><ErrorNotice message={error.message} onRetry={refreshAll} /></div>}
        {!data && loading && <Loading />}
        {data && (
          <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
            {data.totalItems === 0 && <p className="py-10 text-center text-xl">{EMPTY[status]}</p>}
            {data.items.length > 0 && (
              <ul aria-label="Reviews" className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                {data.items.map((review) => <ReviewCard key={review.id} review={review} refresh={refreshAll} />)}
              </ul>
            )}
            <Pages data={data} noun="review" onChange={setPage} />
          </div>
        )}
      </Top>
    </>
  );
}

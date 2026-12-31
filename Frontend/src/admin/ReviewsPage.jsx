import { Check, EyeOff, House, Quote } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Pager from '../components/Pager.jsx';
import { Stars } from '../components/Stars.jsx';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { GREEN, RED, YELLOW } from '../lib/colours.js';
import { formatStamp } from '../lib/format.js';
import { Band, Body } from './Band.jsx';
import { LINK, SOLID } from './buttons.js';
import { Loading, Title } from './parts.jsx';
import Pills from './Pills.jsx';

const moodOf = (rating) => (rating >= 4 ? GREEN : rating === 3 ? YELLOW : RED);

const FILTERS = [['PENDING', 'New'], ['APPROVED', 'On the homepage'], ['HIDDEN', 'Private'], ['', 'All']];
const EMPTY = { PENDING: 'You have read every review.', APPROVED: 'No review is on the homepage.', HIDDEN: 'No private reviews.', '': 'No reviews yet. Customers can rate an order once it is delivered.' };

function ReviewTile({ review, refresh }) {
  const { busy, failure, run } = useRequest();
  const { bg, ink } = moodOf(review.rating);
  const setStatus = async (status) => {
    await run(() => api.put(`/api/admin/reviews/${review.id}/status`, { status, updatedAt: review.updatedAt }));
    await refresh(); // after a refusal too, because the customer may have changed the words
  };
  return (
    <li style={{ backgroundColor: bg, color: ink }} className="flex flex-col rounded-[2rem] p-6">
      <Stars rating={review.rating} className="size-8" />
      {review.comment ? (
        <p className="mt-3 font-display text-2xl leading-snug font-medium break-words whitespace-pre-line">“{review.comment}”</p>
      ) : (
        <p className="mt-3 text-xl">Stars only, no words.</p>
      )}
      <p className="mt-3 mb-4">
        <span className="font-bold">{review.customerName}</span>, {formatStamp(review.updatedAt)}
        <br />
        <Link to={`/admin/orders/${review.orderNumber}`} className="font-semibold underline underline-offset-4">Order {review.orderNumber}</Link>
      </p>
      {failure && <p role="alert" className="mb-3 rounded-2xl bg-white px-3 py-2 font-semibold text-chilli">{failure}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2">
        {review.status !== 'APPROVED' && review.comment && (
          <button type="button" aria-disabled={busy} onClick={() => setStatus('APPROVED')} className={SOLID}><House aria-hidden="true" className="size-5 shrink-0" /> Show on homepage</button>
        )}
        {review.status !== 'HIDDEN' && (
          <button type="button" aria-disabled={busy} onClick={() => setStatus('HIDDEN')} className={review.comment ? LINK : SOLID}>
            {review.comment ? <EyeOff aria-hidden="true" className="size-5 shrink-0" /> : <Check aria-hidden="true" className="size-5 shrink-0" />}
            {review.status === 'APPROVED' ? 'Take off the homepage' : review.comment ? 'Keep it private' : 'Mark as read'}
          </button>
        )}
      </div>
    </li>
  );
}

function headline(summary) {
  if (!summary) return ['Reviews', YELLOW];
  if (summary.pending) return [`${summary.pending} new ${summary.pending === 1 ? 'review' : 'reviews'}`, YELLOW];
  return [summary.total ? 'No new reviews' : 'No reviews yet', GREEN];
}

export default function ReviewsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'PENDING';
  const [page, setPage] = useState(0);
  const summary = useLive('/api/admin/reviews/summary');
  const { data, error, loading, refresh } = useLive(`/api/admin/reviews?size=12&page=${page}${status && `&status=${status}`}`);
  const [title, theme] = headline(summary.data);
  const refreshAll = () => Promise.all([refresh(), summary.refresh()]);

  return (
    <>
      <PageMeta title="Reviews" description="What customers say." />
      <Band theme={theme}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <Title>{title}</Title>
            {summary.data?.total > 0 && (
              <p className="mt-3 text-xl">
                <strong className="font-display text-3xl">{summary.data.averageRating.toFixed(1)}</strong> out of 5 stars, from {summary.data.total} {summary.data.total === 1 ? 'review' : 'reviews'}
              </p>
            )}
          </div>
          <ButtonLink to="/admin/reviews/quotes" variant="light"><Quote aria-hidden="true" className="size-5 shrink-0" /> Homepage quotes</ButtonLink>
        </div>
        <div className="mt-7">
          <Pills label="Reviews" options={FILTERS} value={status} onChange={(next) => { setPage(0); setParams({ status: next }, { replace: true }); }} />
        </div>
      </Band>
      <Body>
        {status === 'PENDING' && <p className="mb-6 max-w-2xl">Nobody but you sees a review until you show it on the homepage. It then appears with the customer’s first name only.</p>}
        {error && <div className="mb-6"><ErrorNotice message={error.message} onRetry={refreshAll} /></div>}
        {loading && <Loading />}
        {data && data.items.length === 0 && (
          page > 0
            ? <p className="py-10 text-center text-xl"><button type="button" onClick={() => setPage(0)} className={LINK}>Back to the newest reviews</button></p>
            : <p className="py-10 text-center text-xl">{EMPTY[status]}</p>
        )}
        {data && data.items.length > 0 && (
          <>
            <ul aria-label="Reviews" className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data.items.map((review) => <ReviewTile key={review.id} review={review} refresh={refreshAll} />)}
            </ul>
            <Pager page={page} data={data} noun="review" onChange={setPage} />
          </>
        )}
      </Body>
    </>
  );
}

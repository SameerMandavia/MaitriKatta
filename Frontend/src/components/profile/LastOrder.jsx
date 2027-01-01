import { Bike, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPaise, formatStamp } from '../../lib/format.js';
import { arrival, isFinished } from '../../lib/tracking.js';
import ButtonLink from '../ButtonLink.jsx';
import { PlateStack } from '../DishPlate.jsx';
import ErrorNotice from '../ErrorNotice.jsx';
import OrderAgain from '../OrderAgain.jsx';
import { StatusBadge } from '../orderStatus.jsx';
import { CARD, TITLE } from './parts.jsx';

function Order({ order }) {
  const finished = isFinished(order);
  const [first, ...others] = order.items;
  const page = `/orders/${order.orderNumber}`;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
      <div className={order.status === 'CANCELLED' ? 'grayscale' : ''}><PlateStack items={order.items} className="size-16" /></div>
      <div className="min-w-0 flex-[1_1_12rem]">
        <h3 className="text-xl leading-tight font-bold wrap-break-word">
          <Link to={page} className="underline-offset-4 hover:underline">{first.name}{others.length > 0 && ` and ${others.length} more`}</Link>
        </h3>
        <p className="mb-1.5 text-ink-soft">{formatStamp(order.placedAt)}, {formatPaise(order.totalPaise)}</p>
        <StatusBadge status={order.status} />
        {!finished && <p className="mt-1.5 font-semibold">{arrival(order).text}</p>}
        {order.status === 'DELIVERED' && !order.review && <Link to={page} className="ml-3 inline-flex min-h-11 items-center font-bold underline underline-offset-4">How was it?</Link>}
      </div>
      <div className="grid gap-2 max-sm:w-full">
        {finished ? <OrderAgain order={order} /> : <ButtonLink to={page}><Bike aria-hidden="true" className="size-5 shrink-0" /> Track order</ButtonLink>}
      </div>
    </div>
  );
}

/** The newest order, to follow it or to order the same again. `orders` is what `useLive` gives for a list with that one. */
export default function LastOrder({ orders: { data, error, loading, refresh } }) {
  const order = data?.items[0];
  return (
    <section aria-labelledby="last-order" className={`p-5 sm:p-6 ${CARD}`}>
      <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4">
        <h2 id="last-order" className={TITLE}>{order && !isFinished(order) ? 'Happening now' : 'Last order'}</h2>
        {data?.totalItems > 1 && <Link to="/orders" className="inline-flex min-h-11 items-center font-display font-bold underline underline-offset-4">See all orders</Link>}
      </div>
      {error && !data && <ErrorNotice message={error.message} onRetry={() => refresh()} />}
      {loading && <div aria-busy="true" aria-label="Loading your last order" className="h-20 animate-pulse rounded-2xl bg-peach" />}
      {order && <Order order={order} />}
      {data && !order && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xl leading-snug">Your first plate is waiting.</p>
          <ButtonLink to="/menu"><UtensilsCrossed aria-hidden="true" className="size-5 shrink-0" /> View menu</ButtonLink>
        </div>
      )}
    </section>
  );
}

import { UtensilsCrossed } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink.jsx';
import { DishPlate } from '../components/DishPlate.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OrderAgain from '../components/OrderAgain.jsx';
import OrderRow from '../components/OrderRow.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Pager from '../components/Pager.jsx';
import { Stars } from '../components/Stars.jsx';
import { useLive } from '../hooks/useLive.js';
import { formatPaise, formatStamp } from '../lib/format.js';
import { arrival, isFinished, STEPS, TRACKING } from '../lib/tracking.js';

const allFinished = (data) => data.items.every(isFinished);

function ActiveOrder({ order }) {
  const { headline, theme } = TRACKING[order.status];
  const step = STEPS.indexOf(order.status);
  return (
    <li style={{ backgroundColor: theme.bg, color: theme.ink }} className="relative flex flex-col rounded-[2rem] px-5 pb-5 transition-colors duration-700 sm:px-7 sm:pb-7">
      <div className="flex items-end justify-between gap-3">
        <div className="-mt-10 flex -space-x-8">
          {order.items.slice(0, 3).map((dish) => <DishPlate key={dish.dishId} dish={dish} className="plate-in size-22 sm:size-32" />)}
        </div>
        <p className="pt-4 font-display text-3xl leading-none font-extrabold">{formatPaise(order.totalPaise)}</p>
      </div>
      <h3 className="mt-4 text-3xl leading-none font-extrabold sm:text-4xl">{headline}</h3>
      <p className="mt-2 text-xl leading-snug">{arrival(order).text}</p>
      <div aria-hidden="true" className="my-5 grid grid-cols-4 gap-2">
        {STEPS.map((status, index) => <span key={status} className={`h-2.5 rounded-full bg-current ${index <= step ? '' : 'opacity-25'}`} />)}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
        <p className="font-display font-bold">{order.orderNumber}</p>
        {/* The link covers the whole card */}
        <ButtonLink to={`/orders/${order.orderNumber}`} variant="light" aria-label={`Track order ${order.orderNumber}`} className="after:absolute after:inset-0 after:rounded-[2rem]">Track order</ButtonLink>
      </div>
    </li>
  );
}

export default function MyOrdersPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(0, Number(params.get('page')) || 0);
  const { data, error, loading, refresh } = useLive(`/api/orders?page=${page}&size=10`, allFinished);
  const active = data?.items.filter((order) => !isFinished(order)) ?? [];
  const past = data?.items.filter(isFinished) ?? [];

  return (
    <>
      <PageMeta title="My orders" description="Your orders." hidden />
      <PageHeader title="My orders" />
      <div className="mx-auto max-w-7xl px-4 py-10 text-maroon-deep sm:px-6">
        {error && <div className="mb-8"><ErrorNotice message={data ? `${error.message} What you see may be out of date.` : error.message} onRetry={() => refresh()} /></div>}
        {loading && <div aria-busy="true" aria-label="Loading" className="h-72 animate-pulse rounded-[2rem] bg-turmeric-soft" />}
        {data?.totalItems === 0 && (
          <div className="grid justify-items-center gap-6 py-6 text-center">
            <p className="grid aspect-square w-64 place-items-center rounded-full border-4 border-dashed border-maroon-deep/40 p-8 font-display text-3xl leading-tight font-extrabold">Your first plate is waiting</p>
            <ButtonLink to="/menu"><UtensilsCrossed aria-hidden="true" className="size-5 shrink-0" /> See the menu</ButtonLink>
          </div>
        )}
        {active.length > 0 && (
          <section aria-labelledby="active" className="mb-14">
            <h2 id="active" className="text-4xl leading-none font-extrabold">Happening now</h2>
            <ul className="mt-16 grid gap-x-6 gap-y-16 lg:grid-cols-2">
              {active.map((order) => <ActiveOrder key={order.orderNumber} order={order} />)}
            </ul>
          </section>
        )}
        {past.length > 0 && (
          <section aria-labelledby="past">
            <h2 id="past" className="mb-3 text-4xl leading-none font-extrabold">Past orders</h2>
            <ul aria-labelledby="past" className="divide-y-3 divide-dashed divide-maroon-deep/20">
              {past.map((order) => (
                <OrderRow key={order.orderNumber} order={order} to={`/orders/${order.orderNumber}`} subtitle={formatStamp(order.placedAt)}>
                  {order.review && <Stars rating={order.review.rating} className="size-4" />}
                  {order.status === 'DELIVERED' && !order.review && <span className="font-bold underline underline-offset-4">How was it?</span>}
                  {/* Above the link that covers the row */}
                  <span className="relative z-1 mt-1 flex flex-col items-end gap-1 md:items-start"><OrderAgain order={order} variant="outline" className="min-h-11! px-4! text-base! whitespace-nowrap" /></span>
                </OrderRow>
              ))}
            </ul>
          </section>
        )}
        {data?.totalItems > 0 && data.items.length === 0 && <p><Link to="/orders" className="font-bold underline underline-offset-4">Back to your newest orders</Link></p>}
        {data?.items.length > 0 && data.totalPages > 1 && <Pager page={page} data={data} onChange={(next) => setParams(next ? { page: next } : {})} />}
      </div>
    </>
  );
}

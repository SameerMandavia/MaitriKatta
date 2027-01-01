import { UtensilsCrossed } from 'lucide-react';
import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink.jsx';
import { DishPlate, PlateStack } from '../components/DishPlate.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OrderAgain from '../components/OrderAgain.jsx';
import { StatusBadge } from '../components/orderStatus.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Pages from '../components/Pages.jsx';
import { Stars } from '../components/Stars.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useLive } from '../hooks/useLive.js';
import { formatPaise, formatStamp } from '../lib/format.js';
import { arrival, headlineOf, isFinished, STEPS, TRACKING } from '../lib/tracking.js';

const CARD = 'rounded-[2rem] border border-coal/15 bg-white';

const PAGE_SIZE = 12; // fills rows of two and of three

const allFinished = (data) => data.items.every(isFinished);

function ActiveOrder({ order }) {
  const { settings } = useSite();
  const { theme } = TRACKING[order.status];
  const step = STEPS.indexOf(order.status);
  return (
    <li className={`relative flex flex-col overflow-hidden ${CARD}`}>
      <div style={{ backgroundColor: theme.bg, color: theme.ink }} className="px-5 pt-5 pb-14 transition-colors duration-700 sm:px-6">
        <h3 className="text-3xl leading-none font-extrabold">{headlineOf(order, settings)}</h3>
        <p className="mt-2 text-button leading-snug font-bold">{arrival(order).text}</p>
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="-mt-10 flex items-end justify-between gap-3">
          <div className="flex -space-x-6">{order.items.slice(0, 3).map((dish) => <DishPlate key={dish.dishId} dish={dish} className="plate-in size-22" />)}</div>
          <p className="font-display text-2xl leading-none font-extrabold">{formatPaise(order.totalPaise)}</p>
        </div>
        <div aria-hidden="true" className="my-5 grid grid-cols-4 gap-2">
          {STEPS.map((status, index) => <span key={status} className={`h-2 rounded-full ${index <= step ? 'bg-orange' : 'bg-coal/15'}`} />)}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <p className="font-display font-bold">{order.orderNumber}</p>
          {/* The link covers the whole card */}
          <ButtonLink to={`/orders/${order.orderNumber}`} aria-label={`Track order ${order.orderNumber}`} className="after:absolute after:inset-0 after:rounded-[2rem]">Track order</ButtonLink>
        </div>
      </div>
    </li>
  );
}

function PastOrder({ order }) {
  return (
    <li className={`relative flex flex-col p-5 hover:border-coal/50 ${CARD}`}>
      <div className="flex items-start justify-between gap-3">
        <div className={order.status === 'CANCELLED' ? 'grayscale' : ''}><PlateStack items={order.items} className="size-16" /></div>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-3 line-clamp-2 font-display text-xl leading-tight font-bold">{order.items.map((item) => `${item.quantity}\u00a0×\u00a0${item.name}`).join(', ')}</p>
      <p className="mt-1 mb-4">
        {/* The link covers the whole card */}
        <Link to={`/orders/${order.orderNumber}`} className="font-semibold whitespace-nowrap after:absolute after:inset-0 after:rounded-[2rem]">{order.orderNumber}</Link>, {formatStamp(order.placedAt)}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-coal/15 pt-4">
        <div>
          <p className="font-display text-2xl leading-none font-extrabold">{formatPaise(order.totalPaise)}</p>
          {order.review && <div className="mt-1.5"><Stars rating={order.review.rating} className="size-4" /></div>}
          {order.status === 'DELIVERED' && !order.review && <p className="mt-1 font-bold underline underline-offset-4">How was it?</p>}
        </div>
        {/* Above the link that covers the card */}
        <div className="relative z-1 flex flex-col items-end gap-1"><OrderAgain order={order} variant="outline" className="px-5! whitespace-nowrap" /></div>
      </div>
    </li>
  );
}

export default function MyOrdersPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(0, Math.trunc(Number(params.get('page'))) || 0);
  const title = useRef(null);
  const { data, error, loading, refresh } = useLive(`/api/orders?page=${page}&size=${PAGE_SIZE}`, allFinished);
  const active = data?.items.filter((order) => !isFinished(order)) ?? [];
  const past = data?.items.filter(isFinished) ?? [];
  const turnTo = (next) => {
    setParams(next ? { page: next } : {});
    title.current.focus({ preventScroll: true }); // the button that was pressed goes away while the page loads
  };

  return (
    <>
      <PageMeta title="My orders" description="Your orders." hidden />
      <PageHeader title="My orders" titleRef={title} />
      <div className="mx-auto max-w-7xl px-4 py-6 text-coal sm:px-6 lg:py-10">
        {error && <div className="mb-8"><ErrorNotice message={data ? `${error.message} What you see may be out of date.` : error.message} onRetry={() => refresh()} /></div>}
        {loading && <div aria-busy="true" aria-label="Loading" className="h-72 animate-pulse rounded-[2rem] bg-peach" />}
        {data?.totalItems === 0 && (
          <div className="grid justify-items-center gap-6 py-6 text-center">
            <p className="grid aspect-square w-64 place-items-center rounded-full border-4 border-dashed border-coal/40 p-8 font-display text-3xl leading-tight font-extrabold">Your first plate is waiting</p>
            <ButtonLink to="/menu"><UtensilsCrossed aria-hidden="true" className="size-5 shrink-0" /> See the menu</ButtonLink>
          </div>
        )}
        {active.length > 0 && (
          <section aria-labelledby="active" className="mb-10">
            <h2 id="active" className="mb-4 text-3xl leading-none sm:text-4xl font-extrabold">Happening now</h2>
            <ul className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {active.map((order) => <ActiveOrder key={order.orderNumber} order={order} />)}
            </ul>
          </section>
        )}
        {past.length > 0 && (
          <section aria-labelledby="past">
            <h2 id="past" className="mb-4 text-3xl leading-none font-extrabold sm:text-4xl">Past orders</h2>
            <ul aria-labelledby="past" className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {past.map((order) => <PastOrder key={order.orderNumber} order={order} />)}
            </ul>
          </section>
        )}
        {data?.totalItems > 0 && data.items.length === 0 && <p><Link to="/orders" className="font-bold underline underline-offset-4">Back to your newest orders</Link></p>}
        {data?.items.length > 0 && data.totalPages > 1 && <Pages data={data} noun="order" onChange={turnTo} />}
      </div>
    </>
  );
}

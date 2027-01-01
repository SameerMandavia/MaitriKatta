import { Banknote, ChevronRight, DatabaseBackup, MessageCircle, ReceiptText, Star, TriangleAlert, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';
import CountUp from '../components/CountUp.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Photo from '../components/Photo.jsx';
import { formatDay, formatPaise } from '../lib/format.js';
import { indiaDay } from '../lib/indiaDays.js';
import BeforeOpening from './BeforeOpening.jsx';
import { CARD } from './buttons.js';
import { useOpenOrders } from './OpenOrders.jsx';
import Sales from './Sales.jsx';
import Top from './Top.jsx';

/** Everything that waits for the admin: how many, what, and where to deal with it. */
const waiting = (now) => [
  [now.newOrders, 'new order', 'new orders', '/admin/orders', ReceiptText],
  [now.openMessages, 'message to answer', 'messages to answer', '/admin/messages', MessageCircle],
  [now.newReviews, 'new review', 'new reviews', '/admin/reviews', Star],
  [now.lowStockDishes, 'dish low in stock', 'dishes low in stock', '/admin/menu', UtensilsCrossed],
  [now.uncollectedOrders, `order with ${formatPaise(now.uncollectedPaise)} cash due`, `orders with ${formatPaise(now.uncollectedPaise)} cash due`, '/admin/orders/all?status=DELIVERED&cash=PENDING', Banknote],
  [now.problems, 'problem on the site', 'problems on the site', '/admin/settings/problems', TriangleAlert],
  [now.backupLate ? 1 : 0, 'daily backup missing', '', '/admin/settings/backups', DatabaseBackup],
].filter(([count]) => count > 0);

/** Without the paise that would flicker while it counts. */
const wholeRupees = (paise) => formatPaise(Math.round(paise / 100) * 100);

const Figure = ({ label, children }) => (
  <div>
    <dt className="text-button font-bold">{label}</dt>
    <dd className="font-display text-3xl leading-none font-extrabold sm:text-4xl">{children}</dd>
  </div>
);

function Today({ now }) {
  return (
    <section aria-label="Today" className="relative mb-5 overflow-hidden rounded-3xl bg-orange glow p-4 sm:p-5">
      <Photo url="/images/dishes/paneer-tikka.jpg" sizes="16rem" className="plate plate-in absolute -top-8 -right-8 w-64 max-md:hidden" />
      <dl className="glass relative flex w-fit flex-wrap items-end gap-x-10 gap-y-4 rounded-2xl border border-white/80 p-4 text-coal max-md:w-full sm:px-6 md:max-w-[calc(100%-14rem)]">
        <div className="max-sm:w-full">
          <dt className="text-button font-bold">Sales today</dt>
          <dd className="font-display text-6xl leading-none font-extrabold tracking-tight sm:text-7xl"><CountUp value={now.salesTodayPaise} format={wholeRupees} /></dd>
        </div>
        <Figure label="Delivered"><CountUp value={now.deliveredToday} /></Figure>
        <Figure label="Still open"><CountUp value={now.openOrders} /></Figure>
        {now.deliveredToday > 0 && <Figure label="Average order"><CountUp value={Math.round(now.salesTodayPaise / now.deliveredToday)} format={wholeRupees} /></Figure>}
      </dl>
    </section>
  );
}

function Waiting({ jobs }) {
  return (
    <section aria-labelledby="waiting" className={`${CARD} mb-5 p-5 sm:p-6`}>
      <h2 id="waiting" className="text-2xl leading-tight font-extrabold">Waiting for you</h2>
      {jobs.length === 0 ? <p>Nothing. You are all caught up.</p> : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {jobs.map(([count, one, many, to, Icon]) => (
            <li key={to}>
              <Link to={to} className="flex min-h-16 items-center gap-4 rounded-2xl bg-linen px-4 py-2 hover:bg-peach">
                <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-peach"><Icon className="size-6" /></span>
                <strong className="font-display text-3xl leading-none font-extrabold">{count}</strong>
                <span className="min-w-0 flex-1 leading-tight font-semibold">{count === 1 ? one : many}</span>
                <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function OverviewPage() {
  const { data, error, refresh } = useOpenOrders().overview;
  return (
    <>
      <PageMeta title="Overview" description="How the restaurant is doing." />
      <Top title="Overview" text={formatDay(indiaDay())}>
        {error && <div className="mb-5"><ErrorNotice message={error.message} onRetry={() => refresh()} /></div>}
        {data ? <><Today now={data} /><Waiting jobs={waiting(data)} /></> : !error && <div aria-busy="true" aria-label="Loading" className="mb-5 h-44 animate-pulse rounded-3xl bg-peach" />}
        <BeforeOpening />
        <Sales />
      </Top>
    </>
  );
}

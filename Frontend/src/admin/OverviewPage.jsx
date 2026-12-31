import { Link } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Photo from '../components/Photo.jsx';
import { useLive } from '../hooks/useLive.js';
import { GREEN, RED, YELLOW } from '../lib/colours.js';
import { formatPaise } from '../lib/format.js';
import { Band, Body } from './Band.jsx';
import BeforeOpening from './BeforeOpening.jsx';
import { Title } from './parts.jsx';
import Sales from './Sales.jsx';


/** Everything that waits for the admin: how many, what, and where to deal with it. */
const waiting = (now) => [
  [now.newOrders, 'new order', 'new orders', '/admin/orders'],
  [now.openMessages, 'message to answer', 'messages to answer', '/admin/messages'],
  [now.newReviews, 'new review', 'new reviews', '/admin/reviews'],
  [now.lowStockDishes, 'dish low in stock', 'dishes low in stock', '/admin/menu'],
  [now.uncollectedOrders, `order with ${formatPaise(now.uncollectedPaise)} cash due`, `orders with ${formatPaise(now.uncollectedPaise)} cash due`, '/admin/orders/all?status=DELIVERED&cash=PENDING'],
  [now.problems, 'problem on the site', 'problems on the site', '/admin/settings/problems'],
].filter(([count]) => count > 0);

function Today({ now }) {
  const jobs = waiting(now);
  return (
    <>
      <Title>{now.deliveredToday > 0 ? `${formatPaise(now.salesTodayPaise)} so far today` : 'No sales yet today'}</Title>
      <p className="mt-3 text-xl">
        {now.deliveredToday} {now.deliveredToday === 1 ? 'order' : 'orders'} delivered{now.openOrders > 0 && `, ${now.openOrders} still open`}.
      </p>
      {jobs.length === 0 ? <p className="mt-7 font-display text-3xl font-bold">Nothing is waiting for you.</p> : (
        <section aria-labelledby="waiting" className="mt-8">
          <h2 id="waiting" className="mb-4 text-2xl leading-none font-extrabold">Waiting for you</h2>
          <ul className="flex flex-wrap gap-x-6 gap-y-6">
            {jobs.map(([count, one, many, to], i) => (
              <li key={to} className="w-28 text-center sm:w-36">
                <Link to={to} className="group block rounded-3xl">
                  {/* An empty plate, with its rim, that carries the number */}
                  <span style={{ animationDelay: `${i * 70}ms` }} className="plate plate-in grid w-full place-items-center bg-cream text-maroon-deep transition-transform duration-300 group-hover:scale-105">
                    <span className="grid size-[78%] place-items-center rounded-full border-2 border-maroon-deep/15 font-display text-6xl leading-none font-extrabold sm:text-7xl"><span className="translate-y-[0.06em]">{count}</span></span>
                  </span>
                  <span className="mt-3 block font-display text-lg leading-tight font-bold underline-offset-4 group-hover:underline">{count === 1 ? one : many}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function OverviewPage() {
  const { data, error, refresh } = useLive('/api/admin/overview');
  const theme = !data ? YELLOW : data.newOrders ? RED : waiting(data).length ? YELLOW : GREEN;
  return (
    <>
      <PageMeta title="Overview" description="How the restaurant is doing." />
      <Band theme={theme}>
        <div className="relative">
          <Photo url="/images/dishes/paneer-tikka.jpg" sizes="30rem" className="plate plate-in absolute -top-6 -right-24 w-[30rem] max-xl:hidden" />
          <div className="relative xl:pr-[25rem]">{data ? <Today now={data} /> : <Title>Overview</Title>}</div>
        </div>
        {error && <div className="mt-6"><ErrorNotice message={error.message} onRetry={() => refresh()} /></div>}
      </Band>
      <Body><BeforeOpening /><Sales /></Body>
    </>
  );
}

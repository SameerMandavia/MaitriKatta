import { Bell, BellOff, BellRing, Smartphone, StickyNote, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useGlide } from '../hooks/useGlide.js';
import { api } from '../lib/api.js';
import { formatDateTime, formatPaise } from '../lib/format.js';
import { isOffice } from '../lib/roles.js';
import { CARD, OUTLINE } from './buttons.js';
import { DishPlate } from '../components/DishPlate.jsx';
import DeliverTo from './DeliverTo.jsx';
import NextStepButton from './NextStepButton.jsx';
import { OPEN_STATUSES as COLUMNS, useOpenOrders } from './OpenOrders.jsx';
import OrderMenu from './OrderMenu.jsx';
import { NewPhoneOrder } from './parts.jsx';
import { OrderTabs } from './Tabs.jsx';
import PauseNote from './PauseOrders.jsx';
import Top from './Top.jsx';
import { STATUS_ICONS, STATUS_LABELS, statusStyle } from '../components/orderStatus.jsx';
import { useOrderActions } from './useOrderActions.js';
import { usePushAlerts } from './usePushAlerts.js';

const EMPTY = {
  PLACED: 'New orders land here.',
  PREPARING: 'Nothing on the stove.',
  OUT_FOR_DELIVERY: 'No one is on the road.',
};

const minutesSince = (time) => Math.max(0, Math.floor((Date.now() - new Date(time)) / 60_000));
const duration = (minutes) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`);
const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

/** The most urgent thing going on. */
function headline(orders) {
  if (!orders) return 'Live orders';
  const [placed, preparing, out] = COLUMNS.map((status) => orders.filter((order) => order.status === status).length);
  if (placed) return count(placed, 'new order is waiting', 'new orders are waiting');
  if (preparing) return count(preparing, 'order in the kitchen', 'orders in the kitchen');
  if (out) return count(out, 'order on the road', 'orders on the road');
  return 'All caught up';
}

/** Every dish still to be cooked, added up over the orders. Orders for later are left out. */
function dishesToCook(orders = []) {
  const dishes = new Map();
  for (const order of orders) {
    if (order.status === 'OUT_FOR_DELIVERY' || order.scheduledFor) continue;
    for (const { dishId, name, quantity } of order.items) {
      dishes.set(dishId, { dishId, name, quantity: (dishes.get(dishId)?.quantity ?? 0) + quantity });
    }
  }
  return [...dishes.values()].sort((a, b) => b.quantity - a.quantity);
}

function ToCook({ dishes }) {
  if (dishes.length === 0) return null;
  return (
    <section aria-labelledby="to-cook" className={`${CARD} mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-5`}>
      <h2 id="to-cook" className="text-xl leading-none font-extrabold">To cook now</h2>
      <ul className="flex flex-wrap gap-2">
        {dishes.map((dish) => (
          <li key={dish.dishId} className="flex items-center gap-2 rounded-full bg-linen py-1 pr-4 pl-1 leading-tight max-sm:px-3 font-semibold">
            <DishPlate dish={dish} className="size-11 max-sm:hidden" />
            <strong key={dish.quantity} className="bump font-display text-2xl leading-none font-extrabold">{dish.quantity}</strong>
            {dish.name}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Fills up as the promised delivery time runs out. */
function Clock({ order }) {
  if (order.scheduledFor) return <p className="font-display font-bold">For {formatDateTime(order.scheduledFor)}</p>;
  const minutes = minutesSince(order.placedAt);
  const late = minutes - order.estimatedMinutes;
  return (
    <div>
      <p className="mb-2 flex flex-wrap items-center justify-between gap-x-2 leading-snug">
        <span className="text-ink-soft">{minutes < 1 ? 'Just now' : `${duration(minutes)} ago`}</span>
        {late > 0
          ? <strong className="rounded-full bg-chilli px-3 font-display text-white">Late by {duration(late)}</strong>
          : <strong className="font-display">{duration(-late)} left</strong>}
      </p>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-coal/12">
        <div className={`h-full rounded-full transition-[width] duration-700 ${late > 0 ? 'bg-chilli' : 'bg-leaf'}`} style={{ width: `${Math.min(100, (minutes / order.estimatedMinutes) * 100)}%` }} />
      </div>
    </div>
  );
}

function OrderCard({ order, isNew, refresh }) {
  const rider = useAuth().user.role === 'DELIVERY';
  const actions = useOrderActions(order.orderNumber, refresh);
  const placed = order.status === 'PLACED';
  return (
    // New orders are tinted, so that they can be seen from across the kitchen
    <li data-glide={order.orderNumber} className={`relative rounded-3xl border p-4 ${placed ? 'border-orange/50 bg-peach' : 'border-coal/12 bg-white'}`}>
      <div className="flex items-start gap-3">
        <div className="flex -space-x-5">
          {order.items.slice(0, 3).map((dish) => <DishPlate key={dish.dishId} dish={dish} className={`size-13 ${isNew ? 'plate-in' : ''}`} />)}
        </div>
        <p className="ml-auto self-center font-display text-2xl leading-none font-extrabold">{formatPaise(order.totalPaise)}</p>
        {!rider && <OrderMenu order={order} />}
      </div>
      <h3 className="text-lg font-bold">
        <Link to={`/admin/orders/${order.orderNumber}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{order.orderNumber}</Link>
      </h3>
      {rider ? <DeliverTo order={order} /> : <p className="-mt-1.5 leading-snug break-words text-ink-soft">{order.customerName}</p>}
      <ul className="my-3 font-display text-xl leading-snug font-semibold">
        {order.items.map((item) => (
          <li key={item.dishId} className="flex gap-2"><span className="min-w-8 font-extrabold">{item.quantity} ×</span> <span className="min-w-0">{item.name}</span></li>
        ))}
      </ul>
      {order.notes && (
        <p className="mb-3 flex gap-2 rounded-2xl bg-peach px-3 py-2 leading-snug font-semibold whitespace-pre-line">
          <StickyNote aria-label="Note" className="size-5 shrink-0" /> <span className="min-w-0 break-words">{order.notes}</span>
        </p>
      )}
      <Clock order={order} />
      {actions.error && <p role="alert" className="mt-3 rounded-2xl bg-white px-3 py-2 font-semibold text-chilli">{actions.error}</p>}
      <NextStepButton order={order} actions={actions} quiet={!placed} className="mt-4 w-full" />
    </li>
  );
}

/** New orders that left the board because their customer cancelled them. The kitchen would wonder where they went. */
function useCancelledByCustomer(orders) {
  const before = useRef(new Map());
  const [cancelled, setCancelled] = useState([]);
  useEffect(() => {
    if (!orders) return;
    const now = new Set(orders.map((order) => order.orderNumber));
    const left = [...before.current.values()].filter((order) => !now.has(order.orderNumber));
    before.current = new Map(orders.filter((order) => order.status === 'PLACED').map((order) => [order.orderNumber, order]));
    for (const { orderNumber } of left) {
      // When this fails there is just no note. The order page still tells who cancelled it.
      api.get(`/api/admin/orders/${orderNumber}`).then(
        ({ order }) => order.cancelledByCustomer && setCancelled((old) => [...old, order]),
        () => {},
      );
    }
  }, [orders]);
  return [cancelled, (orderNumber) => setCancelled((old) => old.filter((order) => order.orderNumber !== orderNumber))];
}

/** One tab per column, for screens that are too narrow for all of them. The numbers tell what happens in the others. */
function ColumnTabs({ shown, count, onChange }) {
  return (
    <div role="group" aria-label="Orders to show" className="sticky top-0 z-30 -mx-4 mb-4 grid grid-cols-3 gap-1.5 bg-linen px-4 py-3 sm:-mx-6 sm:px-6 lg:hidden">
      {COLUMNS.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={shown === status}
          onClick={() => onChange(status)}
          style={shown === status ? statusStyle(status) : undefined}
          className="flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-coal/20 bg-white px-1 font-display leading-none font-bold aria-pressed:border-transparent"
        >
          <span key={count(status)} className="bump text-2xl font-extrabold">{count(status) ?? '…'}</span>
          {status === 'OUT_FOR_DELIVERY' ? 'On the way' : STATUS_LABELS[status]}
        </button>
      ))}
    </div>
  );
}

export default function LiveOrdersPage() {
  const { data, error, loading, refresh, waiting, fresh, sound, toggleSound, ringing } = useOpenOrders();
  const { user } = useAuth();
  const office = isOffice(user);
  const rider = user.role === 'DELIVERY';
  const columns = rider ? ['OUT_FOR_DELIVERY'] : COLUMNS;
  const boardRef = useRef(null);
  useGlide(boardRef);
  const orders = data?.items;
  const [cancelled, dismiss] = useCancelledByCustomer(orders);
  const alerts = usePushAlerts(!rider);
  const [shown, setShown] = useState(columns[0]); // phones have room for one column
  const inColumn = (status) => orders?.filter((order) => order.status === status) ?? [];
  const cashOut = orders?.filter((order) => order.status === 'OUT_FOR_DELIVERY' && order.codPaymentStatus === 'PENDING')
    .reduce((sum, order) => sum + order.totalPaise, 0);

  return (
    <>
      <PageMeta title={waiting ? `(${waiting}) Live orders` : 'Live orders'} description="Orders in progress." />
      <Top
        title={headline(orders)}
        text={cashOut > 0 && user.role !== 'KITCHEN' && <>{rider ? 'Cash to collect:' : 'Riders are bringing back'} <strong>{formatPaise(cashOut)}</strong>{!rider && ' in cash'}.</>}
        actions={(
          <>
            {office && <NewPhoneOrder />}
            {/* Without sound an order is easily missed, so then this button stands out */}
            <button type="button" data-sound aria-pressed={sound} onClick={toggleSound} className={`${OUTLINE} ${sound ? 'bg-white' : 'bg-amber'}`}>
              {sound ? <Bell aria-hidden="true" className="size-5 shrink-0" /> : <BellOff aria-hidden="true" className="size-5 shrink-0" />}
              {sound ? 'Sound is on' : `Turn on sound for ${rider ? 'deliveries' : 'new orders'}`}
            </button>
            {alerts.available && (
              <button type="button" aria-pressed={alerts.on} aria-disabled={alerts.busy} onClick={alerts.toggle} className={`${OUTLINE} bg-white`}>
                <Smartphone aria-hidden="true" className="size-5 shrink-0" />
                {alerts.busy ? 'One moment…' : alerts.on ? 'Alerts are on, also when closed' : 'Alert me when this is closed'}
              </button>
            )}
          </>
        )}
      >
        {office && <OrderTabs />}
        {ringing && <p className="mb-5 flex items-center gap-2 rounded-3xl bg-chilli px-5 py-3 text-xl font-semibold text-white"><BellRing aria-hidden="true" className="shrink-0" /> Tap anywhere to stop the sound.</p>}
        {alerts.problem && <p role="alert" className="mb-5 w-fit max-w-xl rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">{alerts.problem}</p>}
        {office && <PauseNote />}
        {!rider && <ToCook dishes={dishesToCook(orders)} />}
        <p role="status" className="sr-only">{fresh.length > 0 && `New order ${fresh.at(-1)}`}</p>
        <div role="status">
          {cancelled.map(({ orderNumber, customerName }) => (
            <p key={orderNumber} style={statusStyle('CANCELLED')} className="mb-5 flex items-center gap-3 rounded-[2rem] py-2 pr-2 pl-6 text-lg leading-snug">
              <span className="min-w-0 flex-1 break-words">{customerName} cancelled <Link to={`/admin/orders/${orderNumber}`} className="font-bold underline underline-offset-4">{orderNumber}</Link>. The dishes are back in stock.</span>
              <button type="button" aria-label={`Hide the note about ${orderNumber}`} onClick={() => dismiss(orderNumber)} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/15"><X aria-hidden="true" /></button>
            </p>
          ))}
        </div>
        {error && <div className="mb-5"><ErrorNotice message={data ? `${error.message} The orders below may be out of date.` : error.message} onRetry={() => refresh()} /></div>}
        {(loading || data) && (
          <>
          {!rider && <ColumnTabs shown={shown} onChange={setShown} count={(status) => (loading ? null : inColumn(status).length)} />}
          <div ref={boardRef} aria-busy={loading} className={`grid items-start gap-x-5 ${rider ? '' : 'lg:grid-cols-3'}`}>
            {columns.map((status) => {
              const column = inColumn(status);
              const Icon = STATUS_ICONS[status];
              return (
                <section key={status} aria-labelledby={`column-${status}`} className={shown === status ? '' : 'max-lg:hidden'}>
                  <h2 id={`column-${status}`} className="max-lg:sr-only flex items-center justify-between text-2xl leading-none font-extrabold">
                    <span className="flex items-center gap-2.5"><Icon aria-hidden="true" className="size-6 shrink-0" /> {STATUS_LABELS[status]}</span>{' '}
                    {!loading && <span key={column.length} style={statusStyle(status)} className="bump grid h-9 min-w-9 place-items-center rounded-full px-2 text-xl">{column.length}</span>}
                  </h2>
                  {loading && <div className="mt-4 h-64 animate-pulse rounded-[2rem] bg-peach" />}
                  {!loading && column.length === 0 && (
                    <p className="mx-auto mt-8 grid aspect-square w-44 place-items-center rounded-full border-3 border-dashed border-coal/25 p-6 text-center leading-snug">{EMPTY[status]}</p>
                  )}
                  <ul className={rider ? 'mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3' : 'space-y-4 lg:mt-4'}>
                    {column.map((order) => (
                      <OrderCard key={order.orderNumber} order={order} isNew={status === 'PLACED' && fresh.includes(order.orderNumber)} refresh={refresh} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          </>
        )}
        {data?.totalPages > 1 && <p className="mt-6 font-semibold">Showing the oldest 100 of {data.totalItems} orders in progress.</p>}
      </Top>
    </>
  );
}

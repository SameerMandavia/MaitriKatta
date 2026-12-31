import { Bell, BellOff, BellRing, Pause, Smartphone, StickyNote, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useGlide } from '../hooks/useGlide.js';
import { api } from '../lib/api.js';
import { formatDateTime, formatPaise } from '../lib/format.js';
import { Band, Body } from './Band.jsx';
import { DishPlate } from '../components/DishPlate.jsx';
import NextStepButton from './NextStepButton.jsx';
import { OPEN_STATUSES as COLUMNS, useOpenOrders } from './OpenOrders.jsx';
import PausePanel, { usePause } from './PauseOrders.jsx';
import { STATUS_ICONS, STATUS_LABELS, STATUS_THEMES, statusStyle } from '../components/orderStatus.jsx';
import { useOrderActions } from './useOrderActions.js';
import { usePushAlerts } from './usePushAlerts.js';

const EMPTY = {
  PLACED: 'New orders land here.',
  PREPARING: 'Nothing on the stove.',
  OUT_FOR_DELIVERY: 'No one is on the road.',
};

const TOP_BUTTON = 'flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-2 border-current px-5 font-display font-bold hover:bg-black/8';

const minutesSince = (time) => Math.max(0, Math.floor((Date.now() - new Date(time)) / 60_000));
const duration = (minutes) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`);
const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

/** The most urgent thing going on. Its colour can be read from across the kitchen. */
function headline(orders) {
  if (!orders) return ['Live orders', 'PREPARING'];
  const [placed, preparing, out] = COLUMNS.map((status) => orders.filter((order) => order.status === status).length);
  if (placed) return [count(placed, 'new order is waiting', 'new orders are waiting'), 'PLACED'];
  if (preparing) return [count(preparing, 'order in the kitchen', 'orders in the kitchen'), 'PREPARING'];
  if (out) return [count(out, 'order on the road', 'orders on the road'), 'OUT_FOR_DELIVERY'];
  return ['All caught up', 'DELIVERED'];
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
    <section aria-labelledby="to-cook" className="mt-7">
      <h2 id="to-cook" className="mb-3 text-2xl leading-none font-extrabold">To cook now</h2>
      <ul className="flex flex-wrap gap-x-5 gap-y-4">
        {dishes.map((dish) => (
          <li key={dish.dishId} className="w-24 text-center sm:w-32">
            <div className="relative">
              <DishPlate dish={dish} className="plate-in w-full" />
              <strong key={dish.quantity} className="bump absolute -right-1 bottom-0 grid h-11 min-w-11 place-items-center rounded-full bg-maroon-deep px-2 font-display text-2xl leading-none font-extrabold text-cream">
                {dish.quantity}
              </strong>
            </div>
            <p className="mt-2 text-base leading-tight font-semibold">{dish.name}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Fills up as the promised delivery time runs out. */
function Clock({ order, ink }) {
  if (order.scheduledFor) return <p className="font-display font-bold">For {formatDateTime(order.scheduledFor)}</p>;
  const minutes = minutesSince(order.placedAt);
  const late = minutes - order.estimatedMinutes;
  return (
    <div className="w-full">
      <p className="mb-1 flex justify-between gap-2 font-display font-bold">
        <span>{minutes < 1 ? 'Just now' : `${duration(minutes)} ago`}</span>
        <span>{late > 0 ? `Late by ${duration(late)}` : `${duration(-late)} left`}</span>
      </p>
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${ink} 25%, transparent)` }}>
        <div className="h-full rounded-full transition-[width] duration-700" style={{ backgroundColor: ink, width: `${Math.min(100, (minutes / order.estimatedMinutes) * 100)}%` }} />
      </div>
    </div>
  );
}

function OrderCard({ order, isNew, refresh }) {
  const actions = useOrderActions(order.orderNumber, refresh);
  return (
    <li data-glide={order.orderNumber} style={statusStyle(order.status)} className="relative rounded-[2rem] px-4 pb-4 sm:px-5 sm:pb-5">
      <div className="flex items-end justify-between gap-3">
        <div className="-mt-7 flex -space-x-6">
          {order.items.slice(0, 3).map((dish) => <DishPlate key={dish.dishId} dish={dish} className={`size-22 ${isNew ? 'plate-in' : ''}`} />)}
        </div>
        <p className="pt-3 font-display text-3xl leading-none font-extrabold">{formatPaise(order.totalPaise)}</p>
      </div>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-xl font-bold">
          <Link to={`/admin/orders/${order.orderNumber}`} className="-my-1.5 inline-flex min-h-11 items-center underline underline-offset-4">{order.orderNumber}</Link>
        </h3>
        <p className="min-w-0 break-words">{order.customerName}</p>
      </div>
      <ul className="my-2 font-display text-xl leading-snug font-semibold">
        {order.items.map((item) => (
          <li key={item.dishId} className="flex gap-2"><span className="min-w-8 font-extrabold">{item.quantity} ×</span> <span className="min-w-0">{item.name}</span></li>
        ))}
      </ul>
      {order.notes && (
        <p className="mb-3 flex gap-2 rounded-2xl bg-white px-3 py-2 leading-snug font-semibold whitespace-pre-line text-maroon-deep">
          <StickyNote aria-label="Note" className="size-5 shrink-0" /> <span className="min-w-0 break-words">{order.notes}</span>
        </p>
      )}
      <Clock order={order} ink={STATUS_THEMES[order.status].ink} />
      {actions.error && <p role="alert" className="mt-3 rounded-2xl bg-white px-3 py-2 font-semibold text-chilli">{actions.error}</p>}
      <NextStepButton order={order} actions={actions} className="mt-4 w-full" />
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
    <div role="group" aria-label="Orders to show" className="sticky top-27 z-30 -mx-4 mb-4 grid grid-cols-3 gap-1.5 bg-white px-4 py-3 sm:-mx-6 sm:px-6 lg:hidden">
      {COLUMNS.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={shown === status}
          onClick={() => onChange(status)}
          style={shown === status ? statusStyle(status) : undefined}
          className="flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-maroon-deep/20 px-1 font-display leading-none font-bold aria-pressed:border-transparent"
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
  const boardRef = useRef(null);
  useGlide(boardRef);
  const orders = data?.items;
  const [cancelled, dismiss] = useCancelledByCustomer(orders);
  const control = usePause();
  const alerts = usePushAlerts();
  const [title, mood] = headline(orders);
  const [shown, setShown] = useState('PLACED'); // phones have room for one column
  const inColumn = (status) => orders?.filter((order) => order.status === status) ?? [];
  const cashOut = orders?.filter((order) => order.status === 'OUT_FOR_DELIVERY' && order.codPaymentStatus === 'PENDING')
    .reduce((sum, order) => sum + order.totalPaise, 0);

  return (
    <>
      <PageMeta title={waiting ? `(${waiting}) Live orders` : 'Live orders'} description="Orders in progress." />
      <Band theme={STATUS_THEMES[mood]}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h1 className="text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">{title}</h1>
            {cashOut > 0 && <p className="mt-2 text-xl">Riders are bringing back <strong>{formatPaise(cashOut)}</strong> in cash.</p>}
          </div>
          <div className="flex flex-wrap gap-3">
            {control.status && !control.status.pausedUntil && (
              <button type="button" aria-expanded={control.open} onClick={() => control.setOpen(!control.open)} className={TOP_BUTTON}>
                <Pause aria-hidden="true" /> Pause new orders
              </button>
            )}
            <button type="button" data-sound aria-pressed={sound} onClick={toggleSound} className={TOP_BUTTON}>
              {sound ? <Bell aria-hidden="true" /> : <BellOff aria-hidden="true" />}
              {sound ? 'Sound is on' : 'Turn on sound for new orders'}
            </button>
            {alerts.available && (
              <button type="button" aria-pressed={alerts.on} aria-disabled={alerts.busy} onClick={alerts.toggle} className={TOP_BUTTON}>
                <Smartphone aria-hidden="true" />
                {alerts.busy ? 'One moment…' : alerts.on ? 'Alerts are on, also when closed' : 'Alert me when this is closed'}
              </button>
            )}
          </div>
        </div>
        {ringing && <p className="mt-4 flex items-center gap-2 text-xl font-semibold"><BellRing aria-hidden="true" className="shrink-0" /> Tap anywhere to stop the sound.</p>}
        {alerts.problem && <p role="alert" className="mt-4 w-fit max-w-xl rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">{alerts.problem}</p>}
        <PausePanel control={control} />
        <ToCook dishes={dishesToCook(orders)} />
      </Band>
      <Body>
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
          <ColumnTabs shown={shown} onChange={setShown} count={(status) => (loading ? null : inColumn(status).length)} />
          <div ref={boardRef} aria-busy={loading} className="grid items-start gap-x-6 gap-y-10 lg:grid-cols-3">
            {COLUMNS.map((status) => {
              const column = inColumn(status);
              const Icon = STATUS_ICONS[status];
              return (
                <section key={status} aria-labelledby={`column-${status}`} className={shown === status ? '' : 'max-lg:hidden'}>
                  <h2 id={`column-${status}`} className="max-lg:sr-only flex items-center justify-between border-b-3 border-dashed border-maroon-deep/40 pb-2 text-3xl leading-none font-extrabold">
                    <span className="flex items-center gap-2.5"><Icon aria-hidden="true" className="size-7 shrink-0" /> {STATUS_LABELS[status]}</span>{' '}
                    {!loading && <span key={column.length} style={statusStyle(status)} className="bump grid h-11 min-w-11 place-items-center rounded-full px-2 text-2xl">{column.length}</span>}
                  </h2>
                  {loading && <div className="mt-12 h-64 animate-pulse rounded-[2rem] bg-turmeric-soft" />}
                  {!loading && column.length === 0 && (
                    <p className="mx-auto mt-8 grid aspect-square w-48 place-items-center rounded-full border-3 border-dashed border-maroon-deep/40 p-6 text-center leading-snug">{EMPTY[status]}</p>
                  )}
                  <ul className="mt-12 space-y-12">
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
      </Body>
    </>
  );
}

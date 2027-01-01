import { Banknote, ListOrdered, Phone, ReceiptText, UtensilsCrossed } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { WhatsApp } from '../components/Brands.jsx';
import ButtonLink from '../components/ButtonLink.jsx';
import CancelOrder from '../components/CancelOrder.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OrderAgain from '../components/OrderAgain.jsx';
import OrderDishes from '../components/OrderDishes.jsx';
import { Petals, Tick } from '../components/OrderPlaced.jsx';
import OrderSteps from '../components/OrderSteps.jsx';
import OrderTrack from '../components/OrderTrack.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import ReviewBox from '../components/ReviewBox.jsx';
import RiderRoad from '../components/RiderRoad.jsx';
import Totals from '../components/Totals.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useBandColours } from '../hooks/useBandColours.js';
import { useLive } from '../hooks/useLive.js';
import { useWide } from '../hooks/useWide.js';
import { formatPhone, formatStamp } from '../lib/format.js';
import { rememberCelebrated, wasCelebrated } from '../lib/celebrated.js';
import { arrival, headlineOf, isFinished, TRACKING } from '../lib/tracking.js';
import { whatsappUrl, wordsOf } from '../lib/website.js';
import NotFoundPage from './NotFoundPage.jsx';

const CARD = 'min-w-0 rounded-[2rem] border border-coal/15 bg-white p-5 text-coal sm:p-6';

function CallUs({ children }) {
  const phone = useSite().settings?.restaurantPhone;
  if (!phone) return null;
  return (
    <p>
      {children}{' '}
      <a href={`tel:${phone}`} className="inline-flex items-center gap-1 py-1 font-bold whitespace-nowrap underline underline-offset-4">
        <Phone aria-hidden="true" className="size-4" /> {formatPhone(phone)}
      </a>
    </p>
  );
}

function Status({ order }) {
  const { settings } = useSite();
  if (order.status === 'CANCELLED') {
    return (
      <div className="mt-3 text-xl font-bold">
        {order.cancelledByCustomer && <p>You cancelled this order. There is nothing to pay.</p>}
        {order.cancelReason && <p className="break-words">Reason: {order.cancelReason}</p>}
        <CallUs>Questions? Call us on</CallUs>
      </div>
    );
  }
  if (order.status === 'DELIVERED') return <p className="mt-3 text-xl font-bold">{wordsOf(settings, 'trackingThanks')}</p>;
  const { late, text } = arrival(order);
  return (
    <div className="mt-3 text-xl font-bold">
      <p>{text}</p>
      {late && <CallUs>Ask us how it is going:</CallUs>}
    </div>
  );
}

export default function OrderPage() {
  const { orderNumber } = useParams();
  const { settings } = useSite();
  const justPlaced = useLocation().state?.justPlaced;
  const { data: order, error, loading, refresh } = useLive(`/api/orders/${encodeURIComponent(orderNumber)}`, isFinished);
  const wide = useWide();
  // Once per order: reloading the page or coming back to it is no new order
  const [celebrate] = useState(() => justPlaced && !wasCelebrated(orderNumber));
  useEffect(() => {
    if (celebrate) rememberCelebrated(orderNumber);
  }, [celebrate, orderNumber]);
  const titleRef = useRef(null);
  const cancelledHere = useRef(false);
  useEffect(() => {
    // The button that was pressed is gone, so go on from what replaced it
    if (order?.status === 'CANCELLED' && cancelledHere.current) titleRef.current?.focus();
  }, [order?.status]);
  useBandColours(TRACKING[order?.status ?? 'PLACED'].theme);
  if (error?.status === 404) return <NotFoundPage />;

  const isNew = justPlaced && order?.status === 'PLACED';
  const headline = !order ? 'Your order' : isNew ? 'Order placed' : headlineOf(order, settings);
  const finished = order && isFinished(order);
  const tracked = order && order.status !== 'CANCELLED';
  const collected = order?.codPaymentStatus === 'COLLECTED';
  return (
    <>
      <PageMeta title={order ? `${headline}, ${orderNumber}` : `Order ${orderNumber}`} description="Your order." hidden />
      <div className="relative isolate overflow-hidden">
        <PageHeader title={isNew ? <><Tick />{headline}</> : headline} titleRef={titleRef} className={tracked && !wide ? 'pb-24 text-center *:first:justify-center' : undefined}>
          <p role="status" className="sr-only">{order && headline}</p>
          {tracked && !wide && <p className="mt-2 text-button font-bold">Order {orderNumber}</p>}
          {order && <Status order={order} />}
          {tracked && wide && <OrderTrack order={order} />}
          {loading && <div aria-busy="true" aria-label="Loading" className="h-64" />}
        </PageHeader>
        {isNew && celebrate && <Petals />}
      </div>
      <div className="mx-auto max-w-7xl px-4 py-6 text-coal sm:px-6 lg:py-10">
        {tracked && !wide && <OrderSteps order={order} />}
        {order?.status === 'OUT_FOR_DELIVERY' && <RiderRoad />}
        {error && <div className="mb-8"><ErrorNotice message={order ? `${error.message} What you see may be out of date.` : error.message} onRetry={() => refresh()} /></div>}
        {order?.status === 'DELIVERED' && <ReviewBox order={order} refresh={refresh} />}
        {order && (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-8">
            <div className="grid grid-cols-1 gap-5 lg:col-start-2">
              {!finished && <CancelOrder order={order} refresh={refresh} onCancelled={() => { cancelledHere.current = true; }} />}
              <section aria-labelledby="summary" className={CARD}>
                <h2 id="summary" className="mb-3 text-2xl leading-tight font-extrabold">Bill</h2>
                <Totals prices={order} totalLabel={finished ? 'Total' : 'To pay in cash'} />
                {order.status !== 'CANCELLED' && (
                  <p className="mt-4 flex gap-2 rounded-2xl bg-peach px-4 py-2 leading-snug font-semibold"><Banknote aria-hidden="true" className="size-6 shrink-0" /> {collected ? 'Paid in cash. Thank you!' : 'Please keep the cash ready for the rider.'}</p>
                )}
              </section>
              <section aria-labelledby="deliver-to" className={CARD}>
                <h2 id="deliver-to" className="mb-2 text-2xl leading-tight font-extrabold">Delivering to</h2>
                <p className="text-xl font-semibold break-words">{order.customerName}</p>
                <p className="break-words">{order.deliveryAddress}</p>
                <p>{formatPhone(order.customerPhone)}</p>
              </section>
            </div>
            <div className="lg:col-start-1 lg:row-start-1">
              <div className={CARD}><OrderDishes order={order} title={order.changeReason ? 'Your dishes' : 'What you ordered'} titleSize="text-2xl">
                {order.changeReason && (
                  <div className="mb-3 rounded-3xl bg-peach px-5 py-3 leading-snug">
                    <p className="font-display text-xl font-bold">We changed the dishes of this order</p>
                    <p className="break-words">{order.changeReason}</p>
                  </div>
                )}
              </OrderDishes></div>
              <div className="mt-5 flex flex-wrap gap-3">
                {finished && <OrderAgain order={order} />}
                <ButtonLink to="/orders" variant={finished ? 'outline' : 'primary'}><ListOrdered aria-hidden="true" className="size-5 shrink-0" /> My orders</ButtonLink>
                {order.status === 'DELIVERED' && <ButtonLink to={`/orders/${orderNumber}/bill`} variant="outline"><ReceiptText aria-hidden="true" className="size-5" /> Bill</ButtonLink>}
                <ButtonLink to="/menu" variant="outline"><UtensilsCrossed aria-hidden="true" className="size-5 shrink-0" /> Back to the menu</ButtonLink>
              </div>
              <div className="mt-5">
                <p>Order <strong className="whitespace-nowrap">{orderNumber}</strong>, placed {formatStamp(order.placedAt)}.</p>
                {!finished && <CallUs>Need to change something? Call</CallUs>}
                {settings?.whatsappNumber && <p><a href={whatsappUrl(settings.whatsappNumber, `About my order ${orderNumber}: `)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4"><WhatsApp /> Ask about this order on WhatsApp</a></p>}
                <Link to="/policies/cancellation-refund" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Cancellation policy</Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

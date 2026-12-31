import { Banknote, ListOrdered, Phone, ReceiptText, UtensilsCrossed } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink.jsx';
import CancelOrder from '../components/CancelOrder.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OrderAgain from '../components/OrderAgain.jsx';
import OrderDishes from '../components/OrderDishes.jsx';
import OrderTrack from '../components/OrderTrack.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import ReviewBox from '../components/ReviewBox.jsx';
import Totals from '../components/Totals.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useDishColours } from '../hooks/useDishColours.js';
import { useLive } from '../hooks/useLive.js';
import { formatPhone, formatStamp } from '../lib/format.js';
import { arrival, isFinished, TRACKING } from '../lib/tracking.js';
import NotFoundPage from './NotFoundPage.jsx';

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
  if (order.status === 'CANCELLED') {
    return (
      <div className="mt-3 text-xl">
        {order.cancelledByCustomer && <p>You cancelled this order. There is nothing to pay.</p>}
        {order.cancelReason && <p className="break-words">Reason: {order.cancelReason}</p>}
        <CallUs>Questions? Call us on</CallUs>
      </div>
    );
  }
  if (order.status === 'DELIVERED') return <p className="mt-3 text-xl">Thank you for ordering from us.</p>;
  const { late, text } = arrival(order);
  return (
    <div className="mt-3 text-xl">
      <p>{text}</p>
      {late && <CallUs>Ask us how it is going:</CallUs>}
    </div>
  );
}

export default function OrderPage() {
  const { orderNumber } = useParams();
  const justPlaced = useLocation().state?.justPlaced;
  const { data: order, error, loading, refresh } = useLive(`/api/orders/${encodeURIComponent(orderNumber)}`, isFinished);
  const titleRef = useRef(null);
  const cancelledHere = useRef(false);
  useEffect(() => {
    // The button that was pressed is gone, so go on from what replaced it
    if (order?.status === 'CANCELLED' && cancelledHere.current) titleRef.current?.focus();
  }, [order?.status]);
  useDishColours(TRACKING[order?.status ?? 'PLACED'].theme);
  if (error?.status === 404) return <NotFoundPage />;

  const headline = !order ? 'Your order' : justPlaced && order.status === 'PLACED' ? 'Order placed' : TRACKING[order.status].headline;
  const finished = order && isFinished(order);
  const collected = order?.codPaymentStatus === 'COLLECTED';
  return (
    <>
      <PageMeta title={order ? `${headline}, ${orderNumber}` : `Order ${orderNumber}`} description="Your order." hidden />
      <div className="overflow-hidden">
        <PageHeader title={headline} titleRef={titleRef}>
          <p role="status" className="sr-only">{order && headline}</p>
          {order && <Status order={order} />}
          {order && order.status !== 'CANCELLED' && <OrderTrack order={order} />}
          {order && !finished && <CancelOrder order={order} refresh={refresh} onCancelled={() => { cancelledHere.current = true; }} />}
          {loading && <div aria-busy="true" aria-label="Loading" className="h-64" />}
        </PageHeader>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-10 text-maroon-deep sm:px-6">
        {error && <div className="mb-8"><ErrorNotice message={order ? `${error.message} What you see may be out of date.` : error.message} onRetry={() => refresh()} /></div>}
        {order?.status === 'DELIVERED' && <ReviewBox order={order} refresh={refresh} />}
        {order && (
          <div className="grid items-start gap-10 lg:grid-cols-[1fr_26rem] lg:gap-14">
            <div>
              <OrderDishes order={order} title="What you ordered" />
              <div className="mt-6 flex flex-wrap gap-3">
                {finished && <OrderAgain order={order} />}
                <ButtonLink to="/orders" variant={finished ? 'outline' : 'primary'}><ListOrdered aria-hidden="true" className="size-5 shrink-0" /> My orders</ButtonLink>
                {order.status === 'DELIVERED' && <ButtonLink to={`/orders/${orderNumber}/bill`} variant="outline"><ReceiptText aria-hidden="true" className="size-5" /> Bill</ButtonLink>}
                <ButtonLink to="/menu" variant="outline"><UtensilsCrossed aria-hidden="true" className="size-5 shrink-0" /> Back to the menu</ButtonLink>
              </div>
            </div>
            <div className="grid gap-5">
              <section aria-labelledby="summary" className="rounded-[2rem] bg-turmeric p-6">
                <h2 id="summary" className="mb-4 text-3xl leading-none font-extrabold">Bill</h2>
                <Totals prices={order} totalLabel={finished ? 'Total' : 'To pay in cash'} />
                {order.status !== 'CANCELLED' && (
                  <p className="mt-3 flex gap-2 font-semibold"><Banknote aria-hidden="true" className="mt-0.5 size-6 shrink-0" /> {collected ? 'Paid in cash. Thank you!' : 'Please keep the cash ready for the rider.'}</p>
                )}
              </section>
              <section aria-labelledby="deliver-to" className="rounded-[2rem] bg-turmeric-soft p-6">
                <h2 id="deliver-to" className="mb-2 text-3xl leading-none font-extrabold">Delivering to</h2>
                <p className="text-xl font-semibold break-words">{order.customerName}</p>
                <p className="break-words">{order.deliveryAddress}</p>
                <p>{formatPhone(order.customerPhone)}</p>
              </section>
              <div className="px-6">
                <p>Order <strong className="whitespace-nowrap">{orderNumber}</strong>, placed {formatStamp(order.placedAt)}.</p>
                {!finished && <CallUs>Need to change something? Call</CallUs>}
                <Link to="/policies/cancellation-refund" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Cancellation policy</Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

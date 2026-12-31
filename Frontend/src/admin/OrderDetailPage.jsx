import { Banknote, Check, Phone, Printer, ReceiptText, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ButtonLink, { buttonClass } from '../components/ButtonLink.jsx';
import ConsentBox from '../components/ConsentBox.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import OrderDishes from '../components/OrderDishes.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { Stars } from '../components/Stars.jsx';
import Totals from '../components/Totals.jsx';
import { useLive } from '../hooks/useLive.js';
import { formatDateTime, formatPhone, formatStamp } from '../lib/format.js';
import { Band, Body } from './Band.jsx';
import { LINK, OUTLINE, SOLID } from './buttons.js';
import { DishPlate } from '../components/DishPlate.jsx';
import NextStepButton from './NextStepButton.jsx';
import { BackLink } from './parts.jsx';
import { STATUS_ICONS, STATUS_LABELS, STATUS_THEMES } from '../components/orderStatus.jsx';
import { useOrderActions } from './useOrderActions.js';

function CancelForm({ order, actions, onClose }) {
  const [reason, setReason] = useState('');
  const [missing, setMissing] = useState(false);
  const [returnToStock, setReturnToStock] = useState(order.status === 'PLACED');
  const submit = async (event) => {
    event.preventDefault();
    setMissing(!reason.trim());
    if (reason.trim() && (await actions.cancel(reason, returnToStock))) onClose();
  };
  return (
    <form noValidate onSubmit={submit} className="mt-6 max-w-xl space-y-4 rounded-[2rem] bg-white p-6 text-maroon-deep">
      <h2 className="text-2xl leading-none font-extrabold">Cancel this order</h2>
      <Field
        label="Reason (the customer will see this)"
        autoFocus
        maxLength={500}
        value={reason}
        error={missing && 'Say why the order is cancelled.'}
        onChange={(event) => setReason(event.target.value)}
      />
      <ConsentBox checked={returnToStock} onChange={(event) => setReturnToStock(event.target.checked)}>
        Put the dishes back into stock. Untick this if they were already cooked.
      </ConsentBox>
      <div className="flex flex-wrap gap-3">
        <button type="submit" aria-disabled={actions.busy} className={`${buttonClass()} cursor-pointer bg-chilli!`}>Cancel order</button>
        <button type="button" onClick={onClose} className={OUTLINE}>Keep order</button>
      </div>
    </form>
  );
}

const BACK = <BackLink to="/admin/orders">Back to live orders</BackLink>;

/** The way of an order from placed to delivered. A plate stands at the step it has reached. */
function Journey({ order, history }) {
  const reached = history.map((entry) => entry.status);
  const steps = order.status === 'CANCELLED' ? reached : ['PLACED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  return (
    <ol aria-label="History" className="mt-9 grid gap-y-4 sm:auto-cols-fr sm:grid-flow-col">
      {steps.map((status, index) => {
        const entry = history.find((one) => one.status === status);
        const here = status === order.status;
        const Icon = STATUS_ICONS[status];
        return (
          <li key={status} aria-current={here ? 'step' : undefined} className={`relative flex items-center gap-4 sm:block ${entry ? '' : 'opacity-80'}`}>
            {index < steps.length - 1 && <span aria-hidden="true" className="absolute top-1/2 left-8 h-full border-l-3 border-dashed border-current opacity-50 sm:top-8 sm:h-0 sm:w-full sm:border-t-3 sm:border-l-0" />}
            <span aria-hidden="true" className="relative grid size-16 shrink-0 place-items-center">
              {here ? <DishPlate key={status} dish={order.items[0]} className="plate-in size-16" /> : <span className={`grid size-11 place-items-center rounded-full border-3 ${entry ? 'border-white bg-white text-maroon-deep' : 'dish-colours border-current'}`}><Icon className="size-6" /></span>}
            </span>
            <div className="sm:mt-2 sm:pr-4">
              <p className="font-display text-xl leading-tight font-bold">{status === 'PLACED' ? 'Placed' : STATUS_LABELS[status]}</p>
              {entry && <p className="text-base leading-snug">{formatStamp(entry.at)}{entry.by && ` by ${entry.by}`}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function OrderDetail({ data, refresh }) {
  const { order, customerId, cashCollectedAt, history } = data;
  const actions = useOrderActions(order.orderNumber, refresh);
  const [cancelling, setCancelling] = useState(false);
  const onItsWay = order.status === 'OUT_FOR_DELIVERY';
  const finished = ['DELIVERED', 'CANCELLED'].includes(order.status);
  const collected = order.codPaymentStatus === 'COLLECTED';

  return (
    <>
      <Band theme={STATUS_THEMES[order.status]}>
        {BACK}
        <h1 className="text-5xl leading-none font-extrabold tracking-tight break-words sm:text-7xl">{order.orderNumber}</h1>
        {order.scheduledFor && <p className="mt-2 text-xl font-bold">Wanted {formatDateTime(order.scheduledFor)}</p>}
        {order.cancelledByCustomer && <p className="mt-2 text-xl font-semibold">Cancelled by the customer</p>}
        {order.cancelReason && <p className="mt-2 text-xl font-semibold break-words">Cancelled: {order.cancelReason}</p>}
        <Journey order={order} history={history} />
        <div className="mt-8 flex flex-wrap gap-3">
          <NextStepButton order={order} actions={actions} />
          {onItsWay && !collected && (
            <button type="button" aria-disabled={actions.busy} onClick={() => actions.moveTo('DELIVERED')} className={OUTLINE}><Check aria-hidden="true" className="size-5 shrink-0" /> Delivered, cash still due</button>
          )}
          {order.status === 'DELIVERED' && !collected && (
            <button type="button" aria-disabled={actions.busy} onClick={() => actions.setCash(true)} className={SOLID}><Banknote aria-hidden="true" className="size-5 shrink-0" /> Cash collected</button>
          )}
          <ButtonLink to={`/admin/orders/${order.orderNumber}/ticket`} variant="outline"><Printer aria-hidden="true" className="size-5" /> Ticket</ButtonLink>
          {order.status === 'DELIVERED' && <ButtonLink to={`/admin/orders/${order.orderNumber}/bill`} variant="outline"><ReceiptText aria-hidden="true" className="size-5" /> Bill</ButtonLink>}
          {!finished && !cancelling && <button type="button" onClick={() => setCancelling(true)} className={OUTLINE}><X aria-hidden="true" className="size-5 shrink-0" /> Cancel order</button>}
        </div>
        {actions.error && <p role="alert" className="mt-4 max-w-xl rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">{actions.error}</p>}
        {!finished && cancelling && <CancelForm order={order} actions={actions} onClose={() => setCancelling(false)} />}
      </Band>
      <Body>
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_28rem]">
          <OrderDishes order={order} title="Dishes" />
          <div className="grid gap-5">
            {order.review && (
              <section aria-labelledby="review" className="rounded-[2rem] bg-leaf p-6 text-cream">
                <h2 id="review" className="mb-2 text-3xl leading-none font-extrabold">Customer’s rating</h2>
                <Stars rating={order.review.rating} className="size-7" />
                {order.review.comment && <p className="mt-1 text-xl leading-snug break-words whitespace-pre-line">“{order.review.comment}”</p>}
              </section>
            )}
            <section aria-labelledby="deliver-to" className="rounded-[2rem] bg-rose p-6 text-wine">
              <h2 id="deliver-to" className="mb-2 text-3xl leading-none font-extrabold">Deliver to</h2>
              <p className="text-xl font-semibold break-words">{order.customerName}</p>
              <p className="break-words">{order.deliveryAddress}</p>
              {/* Deleted accounts leave no phone number */}
              {order.customerPhone && <a href={`tel:${order.customerPhone}`} className={`${SOLID} mt-4 whitespace-nowrap`}><Phone aria-hidden="true" className="size-5" /> {formatPhone(order.customerPhone)}</a>}
              {order.customerPhone && customerId && <p className="mt-3"><Link to={`/admin/customers/${customerId}`} className={LINK}><ReceiptText aria-hidden="true" className="size-5 shrink-0" /> All orders of this customer</Link></p>}
            </section>
            <section aria-labelledby="cash" className="rounded-[2rem] bg-turmeric p-6">
              <h2 id="cash" className="mb-3 text-3xl leading-none font-extrabold">Cash</h2>
              <Totals prices={order} />
              <p className="mt-3 font-semibold">
                {collected ? `Collected ${formatStamp(cashCollectedAt)}` : order.status === 'CANCELLED' ? 'Nothing to collect' : 'Not collected yet'}
                {collected && (
                  <button type="button" aria-disabled={actions.busy} onClick={() => actions.setCash(false)} className="ml-3 cursor-pointer py-1 font-bold underline underline-offset-4">Marked by mistake</button>
                )}
              </p>
            </section>
          </div>
        </div>
      </Body>
    </>
  );
}

export default function OrderDetailPage() {
  const { orderNumber } = useParams();
  const { data, error, loading, refresh } = useLive(`/api/admin/orders/${encodeURIComponent(orderNumber)}`);
  return (
    <>
      <PageMeta title={orderNumber} description="One order." />
      {!data && (
        <Body>
          {BACK}
          {loading && <div aria-busy="true" aria-label="Loading" className="h-96 animate-pulse rounded-[2rem] bg-turmeric-soft" />}
        </Body>
      )}
      {error && <Body><ErrorNotice message={error.message} onRetry={() => refresh()} /></Body>}
      {data && <OrderDetail key={orderNumber} data={data} refresh={refresh} />}
    </>
  );
}

import { Banknote, Check, Pencil, Printer, ReceiptText, Tag, Undo2, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import ButtonLink, { buttonClass } from '../components/ButtonLink.jsx';
import ConsentBox from '../components/ConsentBox.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import OrderDishes from '../components/OrderDishes.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { Stars } from '../components/Stars.jsx';
import Totals from '../components/Totals.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLive } from '../hooks/useLive.js';
import { formatDateTime, formatStamp } from '../lib/format.js';
import { isOffice, mayReach } from '../lib/roles.js';
import { Body } from './Band.jsx';
import { CARD, LINK, OUTLINE, SAVE } from './buttons.js';
import { DishPlate } from '../components/DishPlate.jsx';
import ChangeDelivery from './ChangeDelivery.jsx';
import ChangeDishes from './ChangeDishes.jsx';
import DeliverTo from './DeliverTo.jsx';
import MoneyOff from './MoneyOff.jsx';
import NextStepButton from './NextStepButton.jsx';
import { BackLink } from './parts.jsx';
import StaffNotes from './StaffNotes.jsx';
import { STATUS_ICONS, STATUS_LABELS, StatusBadge } from '../components/orderStatus.jsx';
import Top from './Top.jsx';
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
    <form noValidate onSubmit={submit} className="mt-6 max-w-xl space-y-4 rounded-3xl bg-linen p-6">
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
    <ol aria-label="History" className="grid gap-y-4 sm:auto-cols-fr sm:grid-flow-col">
      {steps.map((status, index) => {
        const entry = history.find((one) => one.status === status);
        const here = status === order.status;
        const Icon = STATUS_ICONS[status];
        return (
          <li key={status} aria-current={here ? 'step' : undefined} className={`relative flex items-center gap-4 sm:block ${entry ? '' : 'opacity-80'}`}>
            {index < steps.length - 1 && <span aria-hidden="true" className="absolute top-1/2 left-8 h-full border-l-3 border-dashed border-current opacity-50 sm:top-8 sm:h-0 sm:w-full sm:border-t-3 sm:border-l-0" />}
            <span aria-hidden="true" className="relative grid size-16 shrink-0 place-items-center">
              {here ? <DishPlate key={status} dish={order.items[0]} className="plate-in size-16" /> : <span className={`grid size-11 place-items-center rounded-full border-3 ${entry ? 'border-coal bg-coal text-cream' : 'border-current bg-white'}`}><Icon className="size-6" /></span>}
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

const EDITS = { dishes: ChangeDishes, delivery: ChangeDelivery, money: MoneyOff };

const EditButton = ({ icon: Icon, children, ...props }) => (
  <button type="button" className={`${LINK} shrink-0`} {...props}><Icon aria-hidden="true" className="size-5 shrink-0" /> {children}</button>
);

function OrderDetail({ data, refresh }) {
  const { order, customerId, cashCollectedAt, history } = data;
  const actions = useOrderActions(order.orderNumber, refresh);
  const { user } = useAuth();
  const office = isOffice(user);
  const kitchen = user.role === 'KITCHEN';
  const [cancelling, setCancelling] = useState(Boolean(useLocation().state?.cancel) && office);
  const [editing, setEditing] = useState(null);
  const Edit = EDITS[editing];
  const onItsWay = order.status === 'OUT_FOR_DELIVERY';
  const finished = ['DELIVERED', 'CANCELLED'].includes(order.status);
  const collected = order.codPaymentStatus === 'COLLECTED';
  const canUndo = mayReach(user, order.status) && ['PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.status) && !collected && !order.review;

  return (
    <>
      <Top
        back={BACK}
        title={order.orderNumber}
        text={(
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusBadge status={order.status} />
            {data.takenByPhone && <p className="font-semibold">Taken by phone</p>}
            {order.scheduledFor && <p className="font-bold">Wanted {formatDateTime(order.scheduledFor)}</p>}
            {order.cancelledByCustomer && <p className="font-semibold">Cancelled by the customer</p>}
            {order.cancelReason && <p className="min-w-0 font-semibold break-words">Cancelled: {order.cancelReason}</p>}
          </div>
        )}
      >
        <section aria-label="Progress" className={`${CARD} p-5 sm:p-6`}>
        <Journey order={order} history={history} />
        <div className="mt-6 flex flex-wrap gap-3 border-t border-coal/12 pt-5">
          <NextStepButton order={order} actions={actions} />
          {onItsWay && !collected && !kitchen && (
            <button type="button" aria-disabled={actions.busy} onClick={() => actions.moveTo('DELIVERED')} className={OUTLINE}><Check aria-hidden="true" className="size-5 shrink-0" /> Delivered, cash still due</button>
          )}
          {order.status === 'DELIVERED' && !collected && !kitchen && (
            <button type="button" aria-disabled={actions.busy} onClick={() => actions.setCash(true)} className={SAVE}><Banknote aria-hidden="true" className="size-5 shrink-0" /> Cash collected</button>
          )}
          {user.role !== 'DELIVERY' && <ButtonLink to={`/admin/orders/${order.orderNumber}/ticket`} variant="outline"><Printer aria-hidden="true" className="size-5" /> Ticket</ButtonLink>}
          {office && order.status === 'DELIVERED' && <ButtonLink to={`/admin/orders/${order.orderNumber}/bill`} variant="outline"><ReceiptText aria-hidden="true" className="size-5" /> Bill</ButtonLink>}
          {canUndo && <button type="button" aria-disabled={actions.busy} onClick={() => actions.undo(order.status)} className={OUTLINE}><Undo2 aria-hidden="true" className="size-5 shrink-0" /> Undo last step</button>}
          {office && !finished && !cancelling && <button type="button" onClick={() => setCancelling(true)} className={OUTLINE}><X aria-hidden="true" className="size-5 shrink-0" /> Cancel order</button>}
        </div>
        {actions.error && <p role="alert" className="mt-4 max-w-xl rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">{actions.error}</p>}
        {!finished && cancelling && <CancelForm order={order} actions={actions} onClose={() => setCancelling(false)} />}
        </section>
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className={`${CARD} p-5 sm:p-6`}>
            <OrderDishes order={order} title="Dishes" titleSize="text-2xl" action={office && ['PLACED', 'PREPARING'].includes(order.status) && <EditButton icon={Pencil} onClick={() => setEditing('dishes')}>Change dishes</EditButton>}>
              {order.changeReason && <p className="mb-3 break-words"><span className="font-semibold">Changed after it was placed:</span> {order.changeReason}</p>}
            </OrderDishes>
          </div>
          <div className="grid gap-5">
            {order.review && (
              <section aria-labelledby="review" className="rounded-3xl bg-leaf p-5 text-cream">
                <h2 id="review" className="mb-2 text-2xl leading-tight font-extrabold">Customer’s rating</h2>
                <Stars rating={order.review.rating} className="size-7" />
                {order.review.comment && <p className="mt-1 text-xl leading-snug break-words whitespace-pre-line">“{order.review.comment}”</p>}
              </section>
            )}
            {!kitchen && <section aria-labelledby="deliver-to" className={`${CARD} p-5 sm:p-6`}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <h2 id="deliver-to" className="text-2xl leading-tight font-extrabold">Deliver to</h2>
                {office && !finished && <EditButton icon={Pencil} aria-label="Change delivery details" onClick={() => setEditing('delivery')}>Change</EditButton>}
              </div>
              <DeliverTo order={order} />
              {order.customerPhone && customerId && <p className="mt-3"><Link to={`/admin/customers/${customerId}`} className={LINK}><ReceiptText aria-hidden="true" className="size-5 shrink-0" /> All orders of this customer</Link></p>}
            </section>}
            {!kitchen && <section aria-labelledby="cash" className={`${CARD} p-5 sm:p-6`}>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id="cash" className="text-2xl leading-tight font-extrabold">Cash</h2>
                {office && order.status !== 'CANCELLED' && !collected && <EditButton icon={Tag} onClick={() => setEditing('money')}>Money off</EditButton>}
              </div>
              <Totals prices={order} />
              <p className="mt-3 font-semibold">
                {collected ? `Collected ${formatStamp(cashCollectedAt)}` : order.status === 'CANCELLED' ? 'Nothing to collect' : 'Not collected yet'}
                {collected && (
                  <button type="button" aria-disabled={actions.busy} onClick={() => actions.setCash(false)} className="ml-3 cursor-pointer py-1 font-bold underline underline-offset-4">Marked by mistake</button>
                )}
              </p>
            </section>}
            <StaffNotes notes={data.notes} url={actions.url} refresh={refresh} />
          </div>
        </div>
      </Top>
      {Edit && (
        <Edit
          order={order}
          version={data.version}
          url={actions.url}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            refresh();
          }}
        />
      )}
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
          {loading && <div aria-busy="true" aria-label="Loading" className="h-96 animate-pulse rounded-[2rem] bg-peach" />}
        </Body>
      )}
      {error && <Body><ErrorNotice message={error.message} onRetry={() => refresh()} /></Body>}
      {data && <OrderDetail key={orderNumber} data={data} refresh={refresh} />}
    </>
  );
}

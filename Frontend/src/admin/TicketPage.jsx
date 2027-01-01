import { Printer } from 'lucide-react';
import { useParams } from 'react-router-dom';
import ButtonLink, { buttonClass } from '../components/ButtonLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useApi } from '../hooks/useApi.js';
import { Body } from './Band.jsx';
import { formatDateTime, formatPaise, formatPhone, formatStamp } from '../lib/format.js';

/** Fits an 80 mm receipt printer: dishes for the kitchen above, delivery details for the rider below. */
export default function TicketPage() {
  const { orderNumber } = useParams();
  const { data, error, loading, retry } = useApi(`/api/admin/orders/${encodeURIComponent(orderNumber)}`);
  const order = data?.order;
  return (
    <Body>
      <PageMeta title={`Ticket ${orderNumber}`} description="Kitchen ticket." />
      <div className="mb-6 flex flex-wrap gap-3 print:hidden">
        <button type="button" disabled={!order} onClick={() => window.print()} className={`${buttonClass()} cursor-pointer disabled:opacity-60`}><Printer aria-hidden="true" className="size-5 shrink-0" /> Print</button>
        <ButtonLink to={`/admin/orders/${orderNumber}`} variant="outline">Back to the order</ButtonLink>
      </div>
      {loading && <div aria-busy="true" aria-label="Loading" />}
      {error && <ErrorNotice message={error.message} onRetry={retry} />}
      {order && (
        <article className="w-[72mm] border border-dashed border-black p-[3mm] text-[14px] leading-snug text-black print:border-0 print:p-0">
          <h1 className="text-2xl font-extrabold">{order.orderNumber}</h1>
          <p>{formatStamp(order.placedAt)}</p>
          {order.scheduledFor && <p className="font-bold">Wanted {formatDateTime(order.scheduledFor)}</p>}
          {order.status === 'CANCELLED' && <p className="text-xl font-bold">CANCELLED</p>}
          <ul className="my-3 border-y border-black py-2 text-[17px]">
            {order.items.map((item) => (
              <li key={item.dishId} className="flex gap-2 py-0.5">
                <strong>{item.quantity} ×</strong> <span className="flex-1">{item.name}</span> <span>{item.veg ? 'Veg' : 'Non-veg'}</span>
              </li>
            ))}
          </ul>
          {order.notes && <p className="mb-3 font-bold break-words whitespace-pre-line">Note: {order.notes}</p>}
          <p className="font-bold">{order.customerName}</p>
          {order.customerPhone && <p>{formatPhone(order.customerPhone)}</p>}
          <p className="break-words">{order.deliveryAddress}</p>
          <p className="mt-3 text-lg font-bold">
            {order.codPaymentStatus === 'PENDING' ? `Collect ${formatPaise(order.totalPaise)}` : order.codPaymentStatus === 'COLLECTED' ? 'Cash already collected' : 'Nothing to collect'}
          </p>
        </article>
      )}
    </Body>
  );
}

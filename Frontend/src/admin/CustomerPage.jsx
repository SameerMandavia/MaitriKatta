import { Eye, Phone } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OrderRow from '../components/OrderRow.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useLastData } from '../hooks/useLastData.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatDay, formatPaise, formatPhone, formatStamp } from '../lib/format.js';
import { Body } from './Band.jsx';
import { CARD, OUTLINE } from './buttons.js';
import Pages from './Pages.jsx';
import { BackLink, Failure, Loading } from './parts.jsx';
import Top from './Top.jsx';

const BACK = <BackLink to="/admin/customers">All customers</BackLink>;

function PhoneNumber({ customer }) {
  const [phone, setPhone] = useState(null);
  const { busy, failure, run } = useRequest();
  const show = () => run(async () => setPhone((await api.post(`/api/admin/customers/${customer.id}/reveal-phone`)).phone));
  return (
    <section aria-labelledby="phone" className={`${CARD} mb-5 p-5 sm:p-6`}>
      <h2 id="phone" className="mb-2 text-2xl leading-tight font-extrabold">Phone number</h2>
      {phone ? (
        <a href={`tel:${phone}`} autoFocus className={OUTLINE}><Phone aria-hidden="true" className="size-5" /> {formatPhone(phone)}</a>
      ) : (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <p className="font-display text-xl font-bold">{customer.maskedPhone}</p>
          <button type="button" aria-disabled={busy} onClick={show} className={OUTLINE}><Eye aria-hidden="true" className="size-5" /> Show phone number</button>
        </div>
      )}
      <p className="mt-2 text-base text-ink-soft">
        The <Link to="/admin/settings/activity?about=customers" className="font-semibold underline underline-offset-4">activity log</Link>{phone ? ' now says that you looked at this number.' : ' keeps who looked at a number, and when.'}
      </p>
      <Failure>{failure}</Failure>
    </section>
  );
}

function Customer({ customer }) {
  const [page, setPage] = useState(0);
  const { data: fresh, error, loading, refresh } = useLive(`/api/admin/orders?customerId=${customer.id}&size=10&page=${page}`);
  const { orders, cancelledOrders: cancelled } = customer;
  const data = useLastData(fresh);
  return (
    <Top
      back={BACK}
      title={customer.name}
      text={
        <p>
          {orders > 0 ? `${orders} ${orders === 1 ? 'order' : 'orders'}, ${formatPaise(customer.spentPaise)} spent.` : 'No order yet.'}
          {cancelled > 0 && ` ${cancelled} cancelled.`}
          {` Customer since ${formatDay(customer.joinedAt)}.`}
        </p>
      }
    >
      <PhoneNumber customer={customer} />
      <section aria-labelledby="orders" className={`${CARD} p-5 sm:p-6`}>
        <h2 id="orders" className="text-2xl leading-tight font-extrabold">Orders</h2>
        {error && <ErrorNotice message={error.message} onRetry={() => refresh()} />}
        {!data && loading && <Loading />}
        {data?.totalItems === 0 && <p className="mt-2">Nothing ordered so far.</p>}
        {data?.totalItems > 0 && (
          <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
            <ul aria-label="Orders" className="divide-y divide-maroon-deep/12">
              {data.items.map((order) => <OrderRow key={order.orderNumber} order={order} to={`/admin/orders/${order.orderNumber}`} subtitle={formatStamp(order.placedAt)} />)}
            </ul>
            <Pages data={data} noun="order" onChange={setPage} />
          </div>
        )}
      </section>
    </Top>
  );
}

export default function CustomerPage() {
  const { customerId } = useParams();
  const { data, error, loading, refresh } = useLive(`/api/admin/customers/${encodeURIComponent(customerId)}`);
  return (
    <>
      <PageMeta title={data?.name ?? 'Customer'} description="One customer." />
      {!data && <Body>{BACK}{loading && <Loading />}</Body>}
      {error && <Body><ErrorNotice message={error.message} onRetry={() => refresh()} /></Body>}
      {data && <Customer key={customerId} customer={data} />}
    </>
  );
}

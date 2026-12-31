import { Eye, Phone } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DishPlate } from '../components/DishPlate.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OrderRow from '../components/OrderRow.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Pager from '../components/Pager.jsx';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatDay, formatPaise, formatPhone, formatStamp } from '../lib/format.js';
import { Band, Body } from './Band.jsx';
import { SOLID } from './buttons.js';
import { BackLink, Loading, Title } from './parts.jsx';

const PINK = { bg: '#f7a3b5', ink: '#5a0c26' };
const BACK = <BackLink to="/admin/customers">All customers</BackLink>;

function PhoneNumber({ customer }) {
  const [phone, setPhone] = useState(null);
  const { busy, failure, run } = useRequest();
  const show = () => run(async () => setPhone((await api.post(`/api/admin/customers/${customer.id}/reveal-phone`)).phone));
  return (
    <div className="mt-6">
      {phone ? (
        <a href={`tel:${phone}`} autoFocus className={SOLID}><Phone aria-hidden="true" className="size-5" /> {formatPhone(phone)}</a>
      ) : (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <p className="font-display text-2xl font-bold">{customer.maskedPhone}</p>
          <button type="button" aria-disabled={busy} onClick={show} className={SOLID}><Eye aria-hidden="true" className="size-5" /> Show phone number</button>
        </div>
      )}
      <p className="mt-2 max-w-md text-base">
        The <Link to="/admin/settings/activity?about=customers" className="font-semibold underline underline-offset-4">activity log</Link>{phone ? ' now says that you looked at this number.' : ' keeps who looked at a number, and when.'}
      </p>
      {failure && <p role="alert" className="mt-3 w-fit rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">{failure}</p>}
    </div>
  );
}

function Customer({ customer }) {
  const [page, setPage] = useState(0);
  const { data, error, loading, refresh } = useLive(`/api/admin/orders?customerId=${customer.id}&size=10&page=${page}`);
  const { orders, cancelledOrders: cancelled } = customer;
  const lastDish = data?.items[0]?.items[0];
  return (
    <>
      <Band theme={PINK}>
        <div className="relative">
          {/* What this customer ate last */}
          {page === 0 && lastDish && <DishPlate dish={lastDish} className="plate-in absolute top-0 right-0 size-72 text-8xl! max-lg:hidden" />}
          <div className="lg:pr-80">
            {BACK}
            <Title>{customer.name}</Title>
            <p className="mt-3 text-xl">
              {orders > 0 ? `${orders} ${orders === 1 ? 'order' : 'orders'}, ${formatPaise(customer.spentPaise)} spent.` : 'No order yet.'}
              {cancelled > 0 && ` ${cancelled} cancelled.`}
              {` Customer since ${formatDay(customer.joinedAt)}.`}
            </p>
            <PhoneNumber customer={customer} />
          </div>
        </div>
      </Band>
      <Body>
        <h2 className="mb-3 text-4xl leading-none font-extrabold">Orders</h2>
        {error && <ErrorNotice message={error.message} onRetry={() => refresh()} />}
        {loading && <Loading />}
        {data && data.items.length === 0 && <p className="py-6 text-xl">Nothing ordered so far.</p>}
        {data && data.items.length > 0 && (
          <>
            <ul aria-label="Orders" className="divide-y-3 divide-dashed divide-maroon-deep/20">
              {data.items.map((order) => <OrderRow key={order.orderNumber} order={order} to={`/admin/orders/${order.orderNumber}`} subtitle={formatStamp(order.placedAt)} />)}
            </ul>
            <Pager page={page} data={data} onChange={setPage} />
          </>
        )}
      </Body>
    </>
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

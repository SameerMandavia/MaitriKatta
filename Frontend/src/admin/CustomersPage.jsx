import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DishPlate } from '../components/DishPlate.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Pager from '../components/Pager.jsx';
import { useLastData } from '../hooks/useLastData.js';
import { useLive } from '../hooks/useLive.js';
import { PINK } from '../lib/colours.js';
import { formatDay, formatPaise } from '../lib/format.js';
import { Band, Body } from './Band.jsx';
import { Loading, Title } from './parts.jsx';
import Pills from './Pills.jsx';
import { useSearchText } from './useSearchText.js';

const SORTS = [['LATEST_ORDER', 'Ordered last'], ['MOST_SPENT', 'Spent most'], ['NEWEST', 'Joined last']];

/** `orders` leaves out the cancelled ones, but the last order may be one of them. */
export const orderCount = ({ orders, cancelledOrders: cancelled }) =>
  [orders > 0 && `${orders} ${orders === 1 ? 'order' : 'orders'}`, cancelled > 0 && `${cancelled} cancelled`].filter(Boolean).join(', ');

function CustomerRow({ customer }) {
  return (
    <li className="relative grid grid-cols-[auto_1fr_auto] items-center gap-x-4 py-3 hover:bg-turmeric-soft md:grid-cols-[auto_1.5fr_1.5fr_7rem] md:px-3">
      <DishPlate dish={customer} className="size-16 text-3xl! max-md:row-span-2" />
      <div className="min-w-0">
        {/* The link covers the whole row */}
        <Link to={`/admin/customers/${customer.id}`} className="block truncate font-display text-xl font-bold after:absolute after:inset-0">{customer.name}</Link>
        <p className="leading-snug">{customer.maskedPhone}</p>
      </div>
      <p className="leading-snug max-md:col-span-2 max-md:col-start-2 max-md:row-start-2">
        {customer.lastOrderAt ? `${orderCount(customer)}, the last on ${formatDay(customer.lastOrderAt)}` : `Joined ${formatDay(customer.joinedAt)}, no order yet`}
      </p>
      <p className="text-right font-display text-2xl leading-none font-extrabold max-md:col-start-3 max-md:row-start-1">{formatPaise(customer.spentPaise)}</p>
    </li>
  );
}

export default function CustomersPage() {
  const { typed, setTyped, search } = useSearchText();
  const [order, setOrder] = useState('LATEST_ORDER');
  const [page, setPage] = useState(0);
  const query = new URLSearchParams({ page, size: 20, order });
  if (search) query.set('q', search);
  const { data: fresh, error, loading, refresh } = useLive(`/api/admin/customers?${query}`);
  const data = useLastData(fresh);

  return (
    <>
      <PageMeta title="Customers" description="Everybody with an account." />
      <Band theme={PINK}>
        <Title>{data ? `${data.totalItems} ${data.totalItems === 1 ? 'customer' : 'customers'}${search ? ' found' : ''}` : 'Customers'}</Title>
        <div role="search" className="mt-7 flex flex-wrap items-end gap-x-6 gap-y-4">
          <div className="w-full max-w-md">
            <Field label="Name or last 4 phone digits" type="search" value={typed} onChange={(event) => { setTyped(event.target.value); setPage(0); }} />
          </div>
          <Pills label="Order" options={SORTS} value={order} onChange={(next) => { setOrder(next); setPage(0); }} />
        </div>
      </Band>
      <Body>
        {error && <div className="mb-6"><ErrorNotice message={error.message} onRetry={() => refresh()} /></div>}
        {!data && loading && <Loading />}
        {data && (
          <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
            {data.items.length === 0 ? <p className="py-10 text-center text-xl">{search ? 'Nobody matches.' : 'Nobody has made an account yet.'}</p> : (
              <>
                <ul aria-label="Customers" className="divide-y-3 divide-dashed divide-maroon-deep/20">
                  {data.items.map((customer) => <CustomerRow key={customer.id} customer={customer} />)}
                </ul>
                <Pager page={data.page} data={data} noun="customer" back="Back" next="More" onChange={setPage} />
              </>
            )}
          </div>
        )}
      </Body>
    </>
  );
}

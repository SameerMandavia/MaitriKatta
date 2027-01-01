import { useSearchParams } from 'react-router-dom';
import Dropdown from '../components/Dropdown.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import OrderRow from '../components/OrderRow.jsx';
import { STATUS_LABELS } from '../components/orderStatus.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useLastData } from '../hooks/useLastData.js';
import { useLive } from '../hooks/useLive.js';
import { formatStamp } from '../lib/format.js';
import { CARD } from './buttons.js';
import { OrderTabs } from './Tabs.jsx';
import Pages from '../components/Pages.jsx';
import { NewPhoneOrder } from './parts.jsx';
import Pills from './Pills.jsx';
import Top from './Top.jsx';
import { useSearchText } from './useSearchText.js';

const FILTERS = ['status', 'cash', 'from', 'to'];
const CASH_LABELS = { PENDING: 'Cash due', COLLECTED: 'Cash collected', FAILED: 'No cash' };

export default function AllOrdersPage() {
  const [params, setParams] = useSearchParams();
  const { typed, setTyped, search } = useSearchText();
  const page = Number(params.get('page')) || 0;

  const query = new URLSearchParams({ page, size: 20 });
  if (search) query.set('q', search);
  FILTERS.filter((name) => params.get(name)).forEach((name) => query.set(name, params.get(name)));
  const { data: fresh, error, loading, refresh } = useLive(`/api/admin/orders?${query}`);
  const data = useLastData(fresh);

  const setParam = (name, value) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (name !== 'page') next.delete('page');
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: name !== 'page' },
    );
  const filter = (name) => ({ value: params.get(name) ?? '', onChange: (event) => setParam(name, event.target.value) });

  return (
    <>
      <PageMeta title="All orders" description="Every order." />
      <Top title="All orders" actions={<NewPhoneOrder />}>
        <OrderTabs />
        <div role="search" className={`${CARD} mb-5 p-5`}>
          <div className="mb-4">
            <Pills label="Status" value={params.get('status') ?? ''} onChange={(status) => setParam('status', status)} options={[['', 'All'], ...Object.entries(STATUS_LABELS)]} />
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
            <div className="col-span-2 md:col-span-1">
              <Field
                label="Order number, name or last 4 phone digits"
                type="search"
                value={typed}
                onChange={(event) => {
                  setTyped(event.target.value);
                  setParam('page', null);
                }}
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <Field label="Cash" as={Dropdown} options={[['', 'Any'], ['PENDING', 'Due'], ['COLLECTED', 'Collected']]} {...filter('cash')} />
            </div>
            <Field label="From" type="date" max={params.get('to')} {...filter('from')} />
            <Field label="To" type="date" min={params.get('from')} {...filter('to')} />
          </div>
        </div>
      {error && <ErrorNotice message={error.message} onRetry={() => refresh()} />}
      {!data && loading && <div aria-busy="true" aria-label="Loading" className="h-96 animate-pulse rounded-3xl bg-peach" />}
      {data?.totalItems === 0 && <p className="py-10 text-center text-xl">No orders match.</p>}
      {data?.totalItems > 0 && (
        <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
          <ul aria-label="Orders" className={`${CARD} px-4 sm:px-5 divide-y divide-coal/12`}>
            {data.items.map((order) => (
              <OrderRow key={order.orderNumber} order={order} to={`/admin/orders/${order.orderNumber}`} subtitle={`${formatStamp(order.placedAt)}, ${order.customerName}`}>
                <span className="text-base">{CASH_LABELS[order.codPaymentStatus]}</span>
              </OrderRow>
            ))}
          </ul>
          <Pages data={data} noun="order" onChange={(next) => setParam('page', next)} />
        </div>
      )}
      </Top>
    </>
  );
}

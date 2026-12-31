import { useSearchParams } from 'react-router-dom';
import Dropdown from '../components/Dropdown.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import OrderRow from '../components/OrderRow.jsx';
import { STATUS_LABELS, STATUS_THEMES } from '../components/orderStatus.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Pager from '../components/Pager.jsx';
import { useLive } from '../hooks/useLive.js';
import { formatStamp } from '../lib/format.js';
import { Band, Body } from './Band.jsx';
import Pills from './Pills.jsx';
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
  const { data, error, loading, refresh } = useLive(`/api/admin/orders?${query}`);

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
      <Band theme={STATUS_THEMES[params.get('status')] ?? STATUS_THEMES.PREPARING}>
        <h1 className="mb-5 text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">All orders</h1>
        <div role="search">
          <div className="mb-5">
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
      </Band>
      <Body>
      {error && <ErrorNotice message={error.message} onRetry={() => refresh()} />}
      {loading && <div aria-busy="true" aria-label="Loading" className="h-96 animate-pulse rounded-3xl bg-turmeric-soft" />}
      {data && data.items.length === 0 && <p className="py-10 text-center text-xl">No orders match.</p>}
      {data && data.items.length > 0 && (
        <>
          <ul aria-label="Orders" className="divide-y-3 divide-dashed divide-maroon-deep/20">
            {data.items.map((order) => (
              <OrderRow key={order.orderNumber} order={order} to={`/admin/orders/${order.orderNumber}`} subtitle={`${order.customerName}, ${formatStamp(order.placedAt)}`}>
                <span className="text-base">{CASH_LABELS[order.codPaymentStatus]}</span>
              </OrderRow>
            ))}
          </ul>
          <Pager page={page} data={data} onChange={(next) => setParam('page', next)} />
        </>
      )}
      </Body>
    </>
  );
}

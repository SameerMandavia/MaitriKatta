import { Download } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { DishPlate } from '../components/DishPlate.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import More from '../components/More.jsx';
import { useLastData } from '../hooks/useLastData.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatDay, formatPaise } from '../lib/format.js';
import { indiaDay } from '../lib/indiaDays.js';
import { saveFile } from '../lib/saveFile.js';
import { CARD, OUTLINE } from './buttons.js';
import { Failure, Loading } from './parts.jsx';
import Pills from './Pills.jsx';
import SalesChart from './SalesChart.jsx';
import { salesBars, salesPeriod } from './sales.js';

const RANGES = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['dates', 'Choose dates']];
const orderCount = (number) => `${number} ${number === 1 ? 'order' : 'orders'}`;

function TopDishes({ dishes }) {
  return (
    <section aria-labelledby="top-dishes" className="mt-7 border-t border-maroon-deep/12 pt-5">
      <h3 id="top-dishes" className="mb-3 text-2xl leading-tight font-extrabold">Ordered most</h3>
      <ol className="grid gap-x-8 gap-y-3 sm:grid-cols-2 2xl:grid-cols-3">
        {dishes.map((dish) => (
          <li key={dish.dishId} className="flex items-center gap-4">
            <DishPlate dish={dish} className="plate-in size-16" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="font-display text-xl leading-tight font-bold break-words">{dish.name}</p>
              <p className="text-ink-soft">{formatPaise(dish.salesPaise)}</p>
            </div>
            <p className="whitespace-nowrap"><strong className="font-display text-2xl font-extrabold">{dish.quantity}</strong> sold</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function AddsUp({ totals }) {
  const rows = [['Dishes', totals.dishesPaise], ['Discounts', -totals.discountPaise], ['Delivery', totals.deliveryFeePaise], ['GST', totals.gstPaise]];
  return (
    <section aria-labelledby="adds-up" className="rounded-3xl bg-linen p-5">
      <h3 id="adds-up" className="mb-3 text-2xl leading-none font-extrabold">How it adds up</h3>
      <dl className="space-y-1">
        {rows.filter(([name, paise]) => paise || name === 'Dishes').map(([name, paise]) => (
          <div key={name} className="flex justify-between gap-4"><dt>{name}</dt><dd className="font-semibold">{formatPaise(paise)}</dd></div>
        ))}
        <div className="flex items-baseline justify-between gap-4 border-t-3 border-dashed border-maroon-deep/40 pt-2 font-display text-2xl font-extrabold"><dt>Sales</dt><dd>{formatPaise(totals.salesPaise)}</dd></div>
      </dl>
      <dl className="mt-4 space-y-1">
        <div className="flex justify-between gap-4"><dt>Cash collected</dt><dd className="font-semibold">{formatPaise(totals.salesPaise - totals.cashDuePaise)}</dd></div>
        <div className="flex justify-between gap-4"><dt>Cash not collected yet</dt><dd className="font-semibold">{formatPaise(totals.cashDuePaise)}</dd></div>
      </dl>
    </section>
  );
}

function Figures({ from, to }) {
  const live = useLive(`/api/admin/sales?from=${from}&to=${to}`);
  const data = useLastData(live.data);
  const { busy, failure, run } = useRequest();
  const download = () => run(async () => saveFile(await api.file(`/api/admin/sales/export?from=${from}&to=${to}`), `sales-${from}-to-${to}.csv`));
  if (!data) return live.error ? <ErrorNotice message={live.error.message} onRetry={() => live.refresh()} /> : <Loading />;

  const { totals, cancelledOrders, days, topDishes } = data;
  const bars = salesBars(days);
  const unit = bars.length < days.length ? 'month' : 'day';
  return (
    <>
      {live.error && <div className="mb-6"><ErrorNotice message={`${live.error.message} These figures may be out of date.`} onRetry={() => live.refresh()} /></div>}
      <div aria-busy={live.loading} className={`transition-opacity ${live.loading ? 'opacity-50' : ''}`}>
        <div className={totals.orders > 0 ? 'grid items-start gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,1fr)_20rem]' : ''}>
          <div className="min-w-0">
            <p className="font-display text-5xl leading-none font-extrabold tracking-tight sm:text-6xl">{formatPaise(totals.salesPaise)}</p>
            <p className="mt-2">
              {totals.orders > 0 ? `${orderCount(totals.orders)} delivered, ${formatPaise(Math.round(totals.salesPaise / totals.orders / 100) * 100)} each on average.` : 'No order was delivered in this time.'}
              {cancelledOrders > 0 && ` ${orderCount(cancelledOrders)} cancelled.`}
            </p>
            <p className="text-ink-soft">{formatDay(data.from)} to {formatDay(data.to)}</p>
            {totals.orders > 0 && <SalesChart key={`${data.from} ${data.to}`} bars={bars} label={`Sales per ${unit}`} />}
          </div>
          {totals.orders > 0 && <AddsUp totals={totals} />}
        </div>
        {totals.orders > 0 && (
          <>
            <div className="mt-6 flex flex-wrap items-start gap-x-6 gap-y-3">
              <button type="button" aria-disabled={busy} onClick={download} className={OUTLINE}><Download aria-hidden="true" className="size-5" /> Download for Excel</button>
              <More label={`Show the numbers per ${unit}`} className="w-full sm:w-auto sm:flex-1">
                <table className="mt-2 w-full max-w-lg text-left tabular-nums">
                  <thead className="font-display"><tr><th scope="col" className="py-1.5 capitalize">{unit}</th><th scope="col" className="text-right">Orders</th><th scope="col" className="text-right">Sales</th></tr></thead>
                  <tbody className="divide-y-2 divide-dashed divide-maroon-deep/20">
                    {bars.map((bar) => <tr key={bar.key}><th scope="row" className="py-1.5 font-normal">{bar.name}</th><td className="text-right">{bar.orders}</td><td className="text-right">{formatPaise(bar.salesPaise)}</td></tr>)}
                  </tbody>
                </table>
              </More>
            </div>
            <Failure>{failure}</Failure>
            <TopDishes dishes={topDishes} />
          </>
        )}
      </div>
    </>
  );
}

/** What was sold in a period, which is kept in the address of the page. */
export default function Sales() {
  const [params, setParams] = useSearchParams();
  const today = indiaDay();
  const { range, from, to, problem } = salesPeriod(params, today);
  // Starts from the days that were on show
  const choose = (next) => setParams(next === 'dates' ? { range: next, from, to } : { range: next }, { replace: true });
  const day = (name) => ({ type: 'date', clearable: false, max: today, value: { from, to }[name], onChange: (event) => setParams({ range, from, to, [name]: event.target.value }, { replace: true }) });
  return (
    <section aria-labelledby="sales" className={`${CARD} p-5 sm:p-6`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h2 id="sales" className="text-2xl leading-none font-extrabold">Sales</h2>
        <Pills label="Period" options={RANGES} value={range} onChange={choose} />
        {range === 'dates' && <div className="grid w-full max-w-md grid-cols-2 gap-3"><Field label="First day" {...day('from')} /><Field label="Last day" {...day('to')} /></div>}
      </div>
      {problem ? <p role="status" className="py-10 text-xl">{problem}</p> : <Figures from={from} to={to} />}
    </section>
  );
}

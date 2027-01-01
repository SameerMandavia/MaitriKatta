import { Printer } from 'lucide-react';
import { useSite } from '../context/SiteContext.jsx';
import { formatDay, formatPaise, formatPhone } from '../lib/format.js';
import { buttonClass } from './ButtonLink.jsx';

/** The bill of a delivered order on an A4 page. Printing it to a file makes the PDF, named after the page title. */
export default function Bill({ order, children }) {
  const { settings } = useSite();
  const delivered = order.statusHistory.find(({ status }) => status === 'DELIVERED')?.at;
  if (!delivered) {
    return (
      <div className="text-coal">
        <p className="mb-6 text-xl">The bill is ready once the order has been delivered.</p>
        {children}
      </div>
    );
  }
  const prices = [
    ['Dishes', order.subtotalPaise],
    order.discountPaise > 0 && [`Discount (${order.promoCode})`, -order.discountPaise],
    order.gstPaise > 0 && [`GST on dishes (${Number(order.gstRatePercent)}%)`, order.gstPaise],
    ['Delivery', order.deliveryFeePaise],
    order.moneyOffPaise > 0 && ['Money off', -order.moneyOffPaise],
  ].filter(Boolean);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3 text-coal print:hidden">
        <button type="button" disabled={!settings} onClick={() => window.print()} className={`${buttonClass()} cursor-pointer disabled:opacity-60`}><Printer aria-hidden="true" className="size-5 shrink-0" /> Print or save as PDF</button>
        {children}
      </div>
      {settings && (
        <article aria-label="Bill" className="max-w-[190mm] rounded-3xl border-2 border-coal/20 bg-white p-6 text-base leading-snug text-black sm:p-10 print:max-w-none print:border-0 print:p-0">
          <header className="flex flex-wrap justify-between gap-x-10 gap-y-4 border-b-3 border-black pb-5">
            <div className="max-w-sm">
              <h2 className="text-3xl leading-none font-extrabold">{settings.restaurantName}</h2>
              <p className="mt-2 whitespace-pre-line">{settings.restaurantAddress}</p>
              {settings.restaurantPhone && <p>{formatPhone(settings.restaurantPhone)}</p>}
              {settings.fssaiNumber && <p>FSSAI licence {settings.fssaiNumber}</p>}
              {settings.gstin && <p>GSTIN {settings.gstin}</p>}
            </div>
            <div className="sm:text-right">
              <p className="font-display text-3xl leading-none font-extrabold">Bill</p>
              <p className="mt-2 font-bold">{order.orderNumber}</p>
              <p>{formatDay(delivered)}</p>
            </div>
          </header>
          <div className="my-5">
            <p className="font-bold break-words">{order.customerName}</p>
            <p className="break-words">{order.deliveryAddress}</p>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-y border-black text-left">
                <th scope="col" className="py-2">Dish</th>
                <th scope="col" className="px-2 py-2 text-right">Qty</th>
                <th scope="col" className="px-2 py-2 text-right">Price</th>
                <th scope="col" className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.dishId} className="border-b border-black/20">
                  <td className="py-2">{item.name}</td>
                  <td className="px-2 text-right">{item.quantity}</td>
                  <td className="px-2 text-right">{formatPaise(item.unitPricePaise)}</td>
                  <td className="text-right">{formatPaise(item.lineTotalPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-4 ml-auto w-full max-w-xs">
            {prices.map(([label, paise]) => <div key={label} className="flex justify-between gap-4 py-0.5"><dt>{label}</dt><dd>{formatPaise(paise)}</dd></div>)}
            <div className="mt-2 flex justify-between gap-4 border-t border-black pt-2 text-xl font-bold"><dt>Total</dt><dd>{formatPaise(order.totalPaise)}</dd></div>
          </dl>
          <p className="mt-6">{order.codPaymentStatus === 'COLLECTED' ? 'Paid in cash on delivery.' : 'To be paid in cash.'}</p>
        </article>
      )}
    </>
  );
}

import { Banknote, Pencil } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import ConsentBox from '../ConsentBox.jsx';
import OrderLines from '../OrderLines.jsx';
import Totals from '../Totals.jsx';
import PromoCode from './PromoCode.jsx';

/** What is ordered, what it costs, and what still stands in the way. `prices` has no delivery fee until it is known. */
export default function OrderSummary({ quote, prices, loading, deliveryKnown, scheduled, promoCode, onPromoCode, problems, failure, quoteError, consent }) {
  const promoProblem = quote?.problems.find(({ code }) => code === 'PROMO_INVALID');
  const failureRef = useRef(null);
  useEffect(() => failureRef.current?.focus(), [failure]);
  return (
    <section aria-labelledby="summary" className="self-start rounded-[2rem] bg-turmeric p-5 sm:p-6">
      <h2 id="summary" className="mb-4 text-2xl leading-tight font-extrabold">Your order</h2>
      {!quote && loading && <div aria-busy="true" className="h-48 animate-pulse rounded-3xl bg-white/50" />}
      {quote && (
        <div aria-busy={loading} className={loading ? 'opacity-60' : ''}>
          <OrderLines items={quote.items} />
          <p className="mt-2"><Link to="/cart" className="inline-flex items-center gap-1.5 font-bold underline underline-offset-4"><Pencil aria-hidden="true" className="size-4 shrink-0" /> Change dishes</Link></p>
          <PromoCode applied={promoCode} problem={promoProblem?.message} loading={loading} onApply={onPromoCode} />
          <div className="mt-5 border-t-2 border-maroon-deep/20 pt-5"><Totals prices={prices} totalLabel="To pay in cash" /></div>
          {deliveryKnown && (
            <p className="mt-3 text-base">
              {quote.distanceApproximate ? 'We found your area but not the exact address, so the distance is approximate. ' : ''}
              Distances use map data ©{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap contributors</a>.
            </p>
          )}
        </div>
      )}
      <div role="status">
        {problems.length > 0 && (
          <ul className="mt-5 space-y-2 rounded-3xl bg-white p-4 font-semibold text-chilli">
            {problems.map(({ code, message, dishId }) => <li key={`${code}-${dishId}`}>{message}</li>)}
          </ul>
        )}
      </div>
      {(failure || quoteError) && (
        <p ref={failureRef} tabIndex={-1} role="alert" className="mt-5 rounded-3xl bg-white p-4 font-semibold text-chilli outline-none">
          {failure ?? quoteError}
        </p>
      )}

      <p className="mt-5 flex gap-3">
        <Banknote aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
        <span>
        You pay in cash when the food arrives
        {quote && !scheduled && `, usually in about ${quote.estimatedDeliveryMinutes} minutes`}.
        {' '}You can cancel for free until we start preparing your order.
        </span>
      </p>
      <div className="mt-5">
        <ConsentBox {...consent}>
          I accept the <Link to="/policies/terms" target="_blank">Terms & Conditions</Link>, the{' '}
          <Link to="/policies/privacy" target="_blank">Privacy Policy</Link> and the{' '}
          <Link to="/policies/cancellation-refund" target="_blank">Cancellation & Refund Policy</Link>.
        </ConsentBox>
      </div>
    </section>
  );
}

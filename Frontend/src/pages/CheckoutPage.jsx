import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AddressFields from '../components/AddressFields.jsx';
import { buttonClass } from '../components/ButtonLink.jsx';
import ConsentBox from '../components/ConsentBox.jsx';
import Dropdown from '../components/Dropdown.jsx';
import Field from '../components/Field.jsx';
import OrderLines from '../components/OrderLines.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Totals from '../components/Totals.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { useQuote } from '../hooks/useQuote.js';
import { addressLine, addressOf, EMPTY_ADDRESS, sameAddress, toFormErrors, validateAddress } from '../lib/address.js';
import { api } from '../lib/api.js';
import { checkoutKey, forgetCheckoutKey } from '../lib/checkoutKey.js';
import { formatDateTime, formatPaise } from '../lib/format.js';
import { isIndianMobile, PHONE_ERROR } from '../lib/validation.js';

function Group({ title, children }) {
  return (
    <fieldset className="mb-10">
      <legend className="mb-4 font-display text-3xl leading-none font-extrabold">{title}</legend>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function PromoCode({ applied, problem, loading, onApply }) {
  const [code, setCode] = useState(applied);
  const apply = () => onApply(code.trim().toUpperCase());
  return (
    <div className="mt-5">
      <label htmlFor="promo" className="mb-1 block font-display font-bold">Promo code</label>
      <div className="flex gap-2">
        <input
          id="promo"
          value={code}
          maxLength={40}
          autoComplete="off"
          aria-describedby="promo-result"
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault(); // would submit the order form
              apply();
            }
          }}
          className="min-h-12 w-full min-w-0 rounded-full bg-white px-5 text-ink uppercase"
        />
        {applied ? (
          <button type="button" onClick={() => { setCode(''); onApply(''); }} className={`${buttonClass('outline')} cursor-pointer`}>Remove</button>
        ) : (
          <button type="button" disabled={!code.trim()} onClick={apply} className={`${buttonClass('outline')} cursor-pointer disabled:cursor-not-allowed disabled:opacity-60`}>Apply</button>
        )}
      </div>
      <p id="promo-result" role="status" className="mt-1 font-semibold">
        {applied && !loading && (problem ?? `${applied} applied.`)}
      </p>
    </div>
  );
}

const MAX_ADDRESSES = 10;

/** Lets the customer pick a saved address, or type another one. `chosen` is an id, or null for another one. */
function AddressChoice({ addresses, chosen, onChange }) {
  const option = (id, title, text) => (
    <label key={id} className="flex cursor-pointer items-start gap-3 rounded-3xl border-3 border-maroon-deep/20 px-5 py-4 leading-snug hover:bg-turmeric-soft/50 has-checked:border-maroon has-checked:bg-turmeric-soft has-focus-visible:outline-3">
      <input type="radio" name="savedAddress" checked={chosen === id} onChange={() => onChange(id)} className="mt-0.5 shrink-0 outline-none!" />
      <span className="min-w-0 break-words">
        <strong className="block font-display text-xl">{title}</strong>
        {text}
      </span>
    </label>
  );
  return (
    <div role="radiogroup" aria-label="Address" className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
      {addresses.map(({ id, label, address }) => option(id, label ?? address.line1, addressLine(address)))}
      {option(null, 'Another address', 'Type it in')}
    </div>
  );
}

function CheckoutForm({ addresses, onPlaced }) {
  const { quantities } = useCart();
  const { user, sessionEnded } = useAuth();
  const { settings, status } = useSite();
  const { values, formRef, showErrors, field, checkbox } = useForm({
    name: user.name,
    phone: user.phone ?? '',
    ...EMPTY_ADDRESS,
    saveAddress: false,
    scheduledFor: '',
    notes: '',
    consent: false,
  });
  const { data: slots } = useApi(settings?.scheduledOrdersEnabled ? '/api/restaurant/delivery-slots' : null);
  const [chosen, setChosen] = useState(addresses[0]?.id ?? null);
  const savedAddress = (id) => addressOf(addresses.find((saved) => saved.id === id).address);
  // A saved address needs no button press before its fee is shown
  const [checkedAddress, setCheckedAddress] = useState(() => (chosen === null ? null : savedAddress(chosen)));
  const [promoCode, setPromoCode] = useState('');
  const [failure, setFailure] = useState(null);
  const [placing, setPlacing] = useState(false);
  const failureRef = useRef(null);

  const order = {
    items: Object.entries(quantities).map(([dishId, quantity]) => ({ dishId: Number(dishId), quantity })),
    promoCode: promoCode || null,
    scheduledFor: values.scheduledFor || null,
  };
  const { quote, error: quoteError, loading, refresh } = useQuote({ ...order, address: checkedAddress });

  useEffect(() => {
    if (quoteError?.status === 401) sessionEnded();
  }, [quoteError, sessionEnded]);
  useEffect(() => failureRef.current?.focus(), [failure]);

  // The fee on show must belong to the address in the form
  const address = chosen === null ? addressOf(values) : savedAddress(chosen);
  const addressChecked = sameAddress(address, checkedAddress);
  const outOfRange = quote?.problems.some(({ code }) => code === 'OUT_OF_RANGE');
  const deliveryKnown = addressChecked && !loading && !outOfRange && quote?.deliveryFeePaise != null;
  const prices = quote && (deliveryKnown
    ? quote
    : { ...quote, distanceKm: null, deliveryFeePaise: null, totalPaise: quote.totalPaise - (quote.deliveryFeePaise ?? 0) });
  const promoProblem = quote?.problems.find(({ code }) => code === 'PROMO_INVALID');
  // Nothing in the form can solve this one, except a later delivery time where those are offered
  const closed = quote?.problems.find(({ code }) => ['CLOSED', 'PAUSED'].includes(code));
  const problems = (quote?.problems ?? []).filter(
    ({ code }) => !['PROMO_INVALID', closed?.code].includes(code) && (addressChecked || !['ADDRESS_NOT_FOUND', 'OUT_OF_RANGE'].includes(code)),
  );
  const ready = deliveryKnown && quote.problems.length === 0 && !quoteError;

  const isClosed = Boolean(closed);
  useEffect(() => {
    if (isClosed && status?.open) refresh(); // it opened while this page was open
  }, [isClosed, status?.open, refresh]);

  const choose = (id) => {
    setChosen(id);
    if (id !== null) setCheckedAddress(savedAddress(id));
  };

  const checkAddress = () => {
    if (!showErrors(validateAddress(address))) return;
    if (addressChecked) refresh();
    else setCheckedAddress(address);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (placing || loading) return;
    setFailure(null);
    if (closed) {
      if (slots?.length > 0) showErrors({ scheduledFor: 'Choose a delivery time.' });
      else refresh(); // it may have opened a moment ago
      return;
    }
    if (!ready) {
      checkAddress();
      return;
    }
    const valid = showErrors({
      ...(!values.name.trim() && { name: 'Enter your name.' }),
      ...(!isIndianMobile(values.phone) && { phone: PHONE_ERROR }),
      ...(!values.consent && { consent: 'Please accept the terms and the cancellation policy.' }),
    });
    if (!valid) return;
    setPlacing(true);
    try {
      const placed = await api.post(
        '/api/orders',
        {
          ...order,
          address,
          name: values.name.trim(),
          phone: values.phone,
          notes: values.notes,
          consent: values.consent,
          expectedTotalPaise: quote.totalPaise,
        },
        { headers: { 'Idempotency-Key': checkoutKey(quantities) } },
      );
      if (chosen === null && values.saveAddress) {
        // The order is what matters: when this fails, the address is just not saved
        await api.post('/api/account/addresses', { address }).catch(() => {});
      }
      onPlaced(placed.orderNumber);
    } catch (error) {
      setPlacing(false);
      if (error.status === 401) {
        sessionEnded();
        return;
      }
      if (showErrors(toFormErrors(error.fieldErrors)) || chosen !== null) setFailure(error.message);
      if (error.status === 409) refresh(); // stock, prices or opening hours changed: show the new state
    }
  };

  const buttonText = () => {
    if (placing) return 'Placing your order…';
    if (loading) return 'Checking…';
    if (closed) return slots?.length > 0 ? 'Choose a delivery time' : quote.nextOpening ? `Opens ${formatDateTime(quote.nextOpening)}` : 'Closed for now';
    return ready ? `Place order, ${formatPaise(quote.totalPaise)} in cash` : 'Check delivery fee';
  };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      className="mx-auto grid max-w-7xl gap-10 px-4 py-10 text-maroon-deep sm:px-6 lg:grid-cols-[1fr_26rem] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-5"
    >
      <div className="lg:row-span-2">
        <div role="status">
          {closed && (
            <p className="mb-8 rounded-3xl bg-turmeric-soft p-5 text-xl leading-snug font-semibold">
              {closed.message} {slots?.length > 0 ? 'You can choose a later delivery time below.' : 'Your cart is kept until then.'}
            </p>
          )}
        </div>
        <Group title="Where should we bring it?">
          {addresses.length > 0 && <AddressChoice addresses={addresses} chosen={chosen} onChange={choose} />}
          {chosen === null && (
            <>
              <AddressFields field={field} />
              {addresses.length < MAX_ADDRESSES && (
                <div className="sm:col-span-2"><ConsentBox {...checkbox('saveAddress')}>Save this address for next time</ConsentBox></div>
              )}
            </>
          )}
        </Group>
        <Group title="Who is it for?">
          <Field label="Name" autoComplete="name" maxLength={100} {...field('name')} />
          <Field label="Mobile number" type="tel" autoComplete="tel" maxLength={20} {...field('phone')} />
        </Group>
        <Group title="Anything else?">
          {slots?.length > 0 && (
            <div className="sm:col-span-2">
              <Field label="Delivery time" as={Dropdown} options={[['', 'As soon as possible'], ...slots.map((slot) => [slot, formatDateTime(slot)])]} {...field('scheduledFor')} />
            </div>
          )}
          <div className="sm:col-span-2">
            <Field label="Notes for the kitchen or rider (optional)" as="textarea" rows={3} maxLength={500} {...field('notes')} />
          </div>
        </Group>
      </div>

      <section aria-labelledby="summary" className="self-start rounded-[2rem] bg-turmeric p-6">
        <h2 id="summary" className="mb-4 text-3xl leading-none font-extrabold">Your order</h2>
        {!quote && loading && <div aria-busy="true" className="h-48 animate-pulse rounded-3xl bg-white/50" />}
        {quote && (
          <div aria-busy={loading} className={loading ? 'opacity-60' : ''}>
            <OrderLines items={quote.items} />
            <p className="mt-2"><Link to="/cart" className="font-bold underline underline-offset-4">Change dishes</Link></p>
            <PromoCode applied={promoCode} problem={promoProblem?.message} loading={loading} onApply={setPromoCode} />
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
            {failure ?? quoteError.message}
          </p>
        )}

        <p className="mt-5">
          You pay in cash when the food arrives
          {quote && !values.scheduledFor && `, usually in about ${quote.estimatedDeliveryMinutes} minutes`}.
          {' '}You can cancel for free until we start preparing your order.
        </p>
        <div className="mt-5">
          <ConsentBox {...checkbox('consent')}>
            I accept the <Link to="/policies/terms" target="_blank">Terms & Conditions</Link>, the{' '}
            <Link to="/policies/privacy" target="_blank">Privacy Policy</Link> and the{' '}
            <Link to="/policies/cancellation-refund" target="_blank">Cancellation & Refund Policy</Link>.
          </ConsentBox>
        </div>
      </section>

      {/* On phones and tablets the next step stays in reach at the bottom */}
      <div data-next-step className="sticky bottom-0 z-30 -mx-4 -mt-5 flex items-center gap-4 border-t-2 border-maroon-deep/15 bg-white px-4 py-3 sm:-mx-6 sm:px-6 lg:static lg:m-0 lg:self-start lg:border-0 lg:p-0">
        {prices && !ready && !closed && (
          <p className="shrink-0 leading-tight lg:hidden"><strong className="block font-display text-2xl leading-none font-extrabold">{formatPaise(prices.totalPaise)}</strong> before delivery</p>
        )}
        <button type="submit" aria-disabled={placing || loading} className={`${buttonClass()} min-w-0 flex-1 cursor-pointer leading-tight aria-disabled:cursor-default aria-disabled:opacity-70`}>
          {buttonText()}
        </button>
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  const { count, clear } = useCart();
  const navigate = useNavigate();
  const [placed, setPlaced] = useState(false);
  // Checkout also works without the saved addresses, so an error only means that none are offered
  const { data: addresses, loading } = useApi('/api/account/addresses');
  if (count === 0 && !placed) return <Navigate to="/cart" replace />;

  const finish = (orderNumber) => {
    setPlaced(true);
    forgetCheckoutKey();
    navigate(`/orders/${orderNumber}`, { replace: true, state: { justPlaced: true } });
    clear();
  };

  return (
    <>
      <PageMeta title="Checkout" description="Enter your address and place your order." hidden />
      <PageHeader title="Checkout" />
      {loading && <div aria-busy="true" aria-label="Loading" className="min-h-[60vh]" />}
      {!placed && !loading && <CheckoutForm addresses={addresses ?? []} onPlaced={finish} />}
    </>
  );
}

import { MapPin, StickyNote, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AddressFields from '../components/AddressFields.jsx';
import { buttonClass } from '../components/ButtonLink.jsx';
import ConsentBox from '../components/ConsentBox.jsx';
import Dropdown from '../components/Dropdown.jsx';
import Field from '../components/Field.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import AddressChoice from '../components/checkout/AddressChoice.jsx';
import OrderSummary from '../components/checkout/OrderSummary.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { useQuote } from '../hooks/useQuote.js';
import { addressOf, EMPTY_ADDRESS, sameAddress, toFormErrors, validateAddress } from '../lib/address.js';
import { api } from '../lib/api.js';
import { checkoutKey, forgetCheckoutKey } from '../lib/checkoutKey.js';
import { formatDateTime, formatPaise } from '../lib/format.js';
import { isIndianMobile, PHONE_ERROR } from '../lib/validation.js';

function Group({ title, icon: Icon, children }) {
  return (
    <fieldset className="min-w-0 rounded-[2rem] border border-maroon-deep/15 bg-white p-5 sm:p-7">
      {/* A legend that floats lies inside the border rather than on it */}
      <legend className="float-left mb-4 flex w-full items-center gap-3 font-display text-2xl leading-tight font-extrabold">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-turmeric-soft"><Icon aria-hidden="true" className="size-5" /></span> {title}
      </legend>
      <div className="clear-both grid gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

const MAX_ADDRESSES = 10;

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

  const order = {
    items: Object.entries(quantities).map(([dishId, quantity]) => ({ dishId: Number(dishId), quantity })),
    promoCode: promoCode || null,
    scheduledFor: values.scheduledFor || null,
  };
  const { quote, error: quoteError, loading, refresh } = useQuote({ ...order, address: checkedAddress });

  useEffect(() => {
    if (quoteError?.status === 401) sessionEnded();
  }, [quoteError, sessionEnded]);

  // The fee on show must belong to the address in the form
  const address = chosen === null ? addressOf(values) : savedAddress(chosen);
  const addressChecked = sameAddress(address, checkedAddress);
  const outOfRange = quote?.problems.some(({ code }) => code === 'OUT_OF_RANGE');
  const deliveryKnown = addressChecked && !loading && !outOfRange && quote?.deliveryFeePaise != null;
  const prices = quote && (deliveryKnown
    ? quote
    : { ...quote, distanceKm: null, deliveryFeePaise: null, totalPaise: quote.totalPaise - (quote.deliveryFeePaise ?? 0) });
  // Nothing in the form can solve this one, except a later delivery time where those are offered
  const closed = quote?.problems.find(({ code }) => ['CLOSED', 'PAUSED'].includes(code));
  const problems = (quote?.problems ?? []).filter(
    ({ code }) => !['PROMO_INVALID', closed?.code].includes(code) && (addressChecked || !['ADDRESS_NOT_FOUND', 'OUT_OF_RANGE'].includes(code)),
  );
  const promoInvalid = quote?.problems.some(({ code }) => code === 'PROMO_INVALID');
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
    return ready ? `Place order, ${formatPaise(quote.totalPaise)} in cash` : deliveryKnown ? 'Check again' : 'Check delivery fee';
  };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-6 text-maroon-deep sm:px-6 lg:grid-cols-[minmax(0,1fr)_26rem] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:py-10"
    >
      <div className="flex min-w-0 flex-col gap-5 lg:row-span-2">
        <div role="status" className="empty:-mb-5">
          {closed && (
            <p className="rounded-3xl bg-turmeric-soft p-5 text-xl leading-snug font-semibold">
              {closed.message} {slots?.length > 0 ? 'You can choose a later delivery time below.' : 'Your cart is kept until then.'}
            </p>
          )}
        </div>
        <Group title="Where should we bring it?" icon={MapPin}>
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
        <Group title="Who is it for?" icon={UserRound}>
          <Field label="Name" autoComplete="name" maxLength={100} {...field('name')} />
          <Field label="Mobile number" type="tel" autoComplete="tel" maxLength={20} {...field('phone')} />
        </Group>
        <Group title="Anything else?" icon={StickyNote}>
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

      <OrderSummary
        quote={quote}
        prices={prices}
        loading={loading}
        deliveryKnown={deliveryKnown}
        scheduled={Boolean(values.scheduledFor)}
        promoCode={promoCode}
        onPromoCode={setPromoCode}
        problems={problems}
        failure={failure}
        quoteError={quoteError?.message}
        consent={checkbox('consent')}
      />

      {/* On phones and tablets the next step stays in reach at the bottom */}
      <div data-next-step className="sticky bottom-0 z-30 -mx-4 mt-1 flex items-center gap-4 border-t-2 border-maroon-deep/15 bg-white px-4 py-3 sm:-mx-6 sm:px-6 lg:static lg:m-0 lg:self-start lg:border-0 lg:p-0">
        {prices && !ready && !closed && (
          <p className="shrink-0 leading-tight lg:hidden"><strong className="block font-display text-2xl leading-none font-extrabold">{formatPaise(prices.totalPaise)}</strong> {!deliveryKnown ? 'before delivery' : promoInvalid ? 'promo code not valid' : 'see your order above'}</p>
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

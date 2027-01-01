import { Info, MapPin, StickyNote, UserRound, UtensilsCrossed } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AddressFields from '../components/AddressFields.jsx';
import AddressChoice from '../components/checkout/AddressChoice.jsx';
import Dropdown from '../components/Dropdown.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import PhoneInput from '../components/PhoneInput.jsx';
import Totals from '../components/Totals.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { useQuote } from '../hooks/useQuote.js';
import { useRequest } from '../hooks/useRequest.js';
import { useUnsaved } from '../hooks/useUnsaved.js';
import { addressOf, EMPTY_ADDRESS, sameAddress, toFormErrors, validateAddress } from '../lib/address.js';
import { api } from '../lib/api.js';
import { newKey } from '../lib/checkoutKey.js';
import { formatDateTime, formatPaise } from '../lib/format.js';
import { isIndianMobile, PHONE_ERROR } from '../lib/validation.js';
import { CARD, LINK, SAVE } from './buttons.js';
import { AddDish, DishLine } from './DishLines.jsx';
import { BackLink, Failure } from './parts.jsx';
import Top from './Top.jsx';

const URL_ = '/api/admin/phone-orders';
/** Rules for customers that staff may go past. The server has the same list. */
const STAFF_DECIDE = ['CLOSED', 'PAUSED', 'BELOW_MINIMUM', 'QUANTITY_LIMIT'];

function Part({ title, icon: Icon, children }) {
  return (
    <fieldset className={`${CARD} min-w-0 p-5 sm:p-6`}>
      {/* A legend that floats lies inside the border rather than on it */}
      <legend className="float-left mb-4 flex w-full items-center gap-3 text-2xl leading-tight font-extrabold font-display">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-peach"><Icon aria-hidden="true" className="size-5" /></span> {title}
      </legend>
      <div className="clear-both grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/** Looks up who has this number, as soon as it is complete. */
function useCaller(phone) {
  const number = isIndianMobile(phone) ? phone.replace(/\D/g, '').slice(-10) : null;
  const [found, setFound] = useState({ number: null });
  useEffect(() => {
    if (!number) return undefined;
    const controller = new AbortController();
    api.post(`${URL_}/caller`, { phone: number }, { signal: controller.signal }).then(
      (caller) => setFound({ number, caller }),
      (error) => controller.signal.aborted || setFound({ number, error }),
    );
    return () => controller.abort();
  }, [number]);
  return found.number === number ? found : {};
}

function CallerNote({ caller, error }) {
  if (error) return 'We could not look up this number. You can still take the order.';
  if (!caller) return null;
  const page = caller.customerId && <Link to={`/admin/customers/${caller.customerId}`} target="_blank" className="font-semibold underline underline-offset-4">{caller.name}</Link>;
  if (caller.blocked) return <span className="text-chilli"><strong>This number is blocked.</strong> Unblock {page} first if you want to take the order.</span>;
  if (page) return <>{page} has an account. They will see this order there too.</>;
  return caller.name ? <>{caller.name} ordered by phone before. No account.</> : 'First order with this number.';
}

export default function PhoneOrderPage() {
  const navigate = useNavigate();
  const { settings } = useSite();
  // The name is null until somebody types one, so that the one we know can stand there
  const { values, formRef, showErrors, field } = useForm({ phone: '', name: null, ...EMPTY_ADDRESS, scheduledFor: '', notes: '' });
  const [lines, setLines] = useState([]);
  const [picked, setPicked] = useState({ number: null }); // a saved address, for the caller it belongs to
  const [checkedAddress, setCheckedAddress] = useState(null);
  const [orderKey] = useState(newKey);
  const [dishProblem, setDishProblem] = useState(null);
  const { data: slots } = useApi(settings?.scheduledOrdersEnabled ? '/api/restaurant/delivery-slots' : null);
  const { number, caller, error: callerError } = useCaller(values.phone);
  const { busy, failure, run } = useRequest((errors) => showErrors(toFormErrors(errors)));
  const name = values.name ?? caller?.name ?? '';
  const leave = useUnsaved(lines.length > 0);

  const addresses = caller?.addresses ?? [];
  const typed = addressOf(values);
  const chosen = picked.number === number && number ? picked.id : typed.line1 ? null : addresses[0]?.id ?? null;
  const address = chosen === null ? typed : addressOf(addresses.find(({ id }) => id === chosen).address);
  const addressChecked = chosen !== null || sameAddress(address, checkedAddress);

  const items = lines.filter((line) => line.quantity).map(({ dishId, quantity }) => ({ dishId, quantity }));
  const { quote, error: quoteError, loading, refresh } = useQuote(
    items.length ? { items, address: addressChecked ? address : null, scheduledFor: values.scheduledFor || null } : null, `${URL_}/quote`,
  );
  const problems = quote?.problems ?? [];
  const warnings = problems.filter(({ code }) => STAFF_DECIDE.includes(code));
  const stops = problems.filter(({ code }) => !STAFF_DECIDE.includes(code));
  const ready = addressChecked && !loading && quote?.deliveryFeePaise != null && stops.length === 0 && !quoteError;

  const setQuantity = (dishId, quantity) => setLines((old) => old.map((line) => (line.dishId === dishId ? { ...line, quantity, touched: true } : line)));
  const addDish = (dish) => {
    setDishProblem(null);
    setLines((old) => [...old, { dishId: dish.id, name: dish.name, veg: dish.veg, imageUrl: dish.imageUrl, unitPricePaise: dish.pricePaise, quantity: 1 }]);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy || loading) return;
    const noDishes = items.length === 0;
    setDishProblem(noDishes ? 'Add a dish first.' : null);
    const valid = showErrors({
      ...(!isIndianMobile(values.phone) && { phone: PHONE_ERROR }),
      ...(!name.trim() && { name: 'Enter the name.' }),
      ...(chosen === null && validateAddress(address)),
    });
    if (!valid || noDishes || caller?.blocked) return;
    if (!ready) {
      if (addressChecked) refresh();
      else setCheckedAddress(address);
      return;
    }
    const order = { items, name, phone: values.phone, address, notes: values.notes || null, scheduledFor: values.scheduledFor || null, expectedTotalPaise: quote.totalPaise };
    let placed;
    if (await run(async () => { placed = await api.post(URL_, order, { headers: { 'Idempotency-Key': orderKey } }); })) {
      leave();
      navigate(`/admin/orders/${placed.orderNumber}`, { replace: true });
    } else refresh(); // stock or prices may have changed
  };

  const quiet = (fieldName) => ({ ...field(fieldName), autoComplete: 'off' }); // not the address of whoever works here
  const button = busy ? 'Placing the order…' : loading ? 'Checking…' : ready ? `Place order, ${formatPaise(quote.totalPaise)} in cash` : 'Check delivery fee';

  return (
    <>
      <PageMeta title="New phone order" description="Take an order by phone." />
      <Top back={<BackLink to="/admin/orders">Back to live orders</BackLink>} title="New phone order" text="For somebody who calls. They pay in cash when the food arrives.">
        <form ref={formRef} noValidate onSubmit={submit} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="grid min-w-0 gap-5">
            <Part title="Who is calling?" icon={UserRound}>
              <Field label="Mobile number" as={PhoneInput} maxLength={20} {...quiet('phone')} />
              <Field label="Name" maxLength={100} {...quiet('name')} value={name} />
              <p role="status" className="leading-snug empty:hidden sm:col-span-2"><CallerNote caller={caller} error={callerError} /></p>
            </Part>
            <Part title="What would they like?" icon={UtensilsCrossed}>
              <div className="min-w-0 space-y-3 sm:col-span-2">
                {lines.length > 0 && (
                  <ul aria-label="Dishes in this order" className="divide-y-2 divide-dashed divide-coal/15">
                    {lines.map((line) => <DishLine key={line.dishId} line={line} onChange={(quantity) => setQuantity(line.dishId, quantity)} />)}
                  </ul>
                )}
                <p role="status" className="sr-only">{lines.length > 0 && `${lines.at(-1).name} is in the order.`}</p>
                <Failure>{dishProblem}</Failure>
                <AddDish taken={lines.map((line) => line.dishId)} onAdd={addDish} />
              </div>
            </Part>
            <Part title="Where to?" icon={MapPin}>
              {addresses.length > 0 && <AddressChoice addresses={addresses} chosen={chosen} onChange={(id) => setPicked({ number, id })} />}
              {chosen === null && (
                <>
                  {caller?.lastAddress && <p className="leading-snug break-words sm:col-span-2"><span className="font-semibold">Last time:</span> {caller.lastAddress}</p>}
                  <AddressFields field={quiet} />
                </>
              )}
            </Part>
            <Part title="Anything else?" icon={StickyNote}>
              {slots?.length > 0 && (
                <div className="sm:col-span-2">
                  <Field label="Delivery time" as={Dropdown} options={[['', 'As soon as possible'], ...slots.map((slot) => [slot, formatDateTime(slot)])]} {...field('scheduledFor')} />
                </div>
              )}
              <div className="sm:col-span-2"><Field label="Notes for the kitchen or rider (optional)" as="textarea" rows={2} maxLength={500} {...field('notes')} /></div>
            </Part>
          </div>

          <section aria-labelledby="summary" className="min-w-0 rounded-3xl bg-peach p-5 sm:p-6 lg:sticky lg:top-5">
            <h2 id="summary" className="mb-3 text-2xl leading-tight font-extrabold">To pay in cash</h2>
            {quote ? <div aria-busy={loading} className={loading ? 'opacity-60' : ''}><Totals prices={quote} totalLabel="Total" /></div> : <p>Add a dish to see the total.</p>}
            {ready && quote.distanceApproximate && <p className="mt-3 leading-snug">We found the area but not the exact address, so the distance is approximate.</p>}
            <div role="status">
              {stops.length > 0 && <ul className="mt-4 space-y-2 rounded-2xl bg-white p-4 font-semibold text-chilli">{stops.map(({ code, message, dishId }) => <li key={`${code}-${dishId}`}>{message}</li>)}</ul>}
              {warnings.length > 0 && (
                <div className="mt-4 rounded-2xl bg-white p-4 leading-snug">
                  <p className="flex gap-2 font-semibold"><Info aria-hidden="true" className="size-5 shrink-0" /> Customers could not order this, but you can:</p>
                  <ul className="mt-1 space-y-1">{warnings.map(({ code, message, dishId }) => <li key={`${code}-${dishId}`}>{message}</li>)}</ul>
                </div>
              )}
            </div>
            {(failure || quoteError) && <p role="alert" className="mt-4 rounded-2xl bg-white p-4 font-semibold text-chilli">{failure ?? quoteError.message} {quoteError && <button type="button" onClick={refresh} className={LINK}>Try again</button>}</p>}
            <button type="submit" aria-disabled={busy || loading || Boolean(caller?.blocked)} className={`${SAVE} mt-5 w-full leading-tight`}>{button}</button>
          </section>
        </form>
      </Top>
    </>
  );
}

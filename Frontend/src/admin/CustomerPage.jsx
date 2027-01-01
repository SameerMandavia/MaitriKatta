import { Ban, Eye, KeyRound, LockOpen, Phone } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import OrderRow from '../components/OrderRow.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { useLastData } from '../hooks/useLastData.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { ask } from '../lib/ask.js';
import { DARK } from '../lib/colours.js';
import { formatDay, formatPaise, formatPhone, formatStamp } from '../lib/format.js';
import Badge from './Badge.jsx';
import { Body } from './Band.jsx';
import { CARD, OUTLINE } from './buttons.js';
import FormDialog from './FormDialog.jsx';
import Pages from '../components/Pages.jsx';
import { BackLink, Failure, Loading } from './parts.jsx';
import Top from './Top.jsx';

const BACK = <BackLink to="/admin/customers">All customers</BackLink>;

function PhoneNumber({ customer }) {
  const [phone, setPhone] = useState(null);
  const { busy, failure, run } = useRequest();
  const show = () => run(async () => setPhone((await api.post(`/api/admin/customers/${customer.id}/reveal-phone`)).phone));
  return (
    <section aria-labelledby="phone" className={`${CARD} p-5 sm:p-6`}>
      <h2 id="phone" className="mb-2 text-2xl leading-tight font-extrabold">Phone number</h2>
      {phone ? (
        <a href={`tel:${phone}`} autoFocus className={OUTLINE}><Phone aria-hidden="true" className="size-5" /> {formatPhone(phone)}</a>
      ) : (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <p className="font-display text-xl font-bold">{customer.maskedPhone}</p>
          <button type="button" aria-disabled={busy} onClick={show} className={OUTLINE}><Eye aria-hidden="true" className="size-5" /> Show phone number</button>
        </div>
      )}
      <p className="mt-2 text-base text-ink-soft">
        The <Link to="/admin/settings/activity?about=customers" className="font-semibold underline underline-offset-4">activity log</Link>{phone ? ' now says that you looked at this number.' : ' keeps who looked at a number, and when.'}
      </p>
      <Failure>{failure}</Failure>
    </section>
  );
}

/** Staff never see or set a password. A code lets the customer choose a new one. */
function LoginHelp({ customer }) {
  const { settings } = useSite();
  const [given, setGiven] = useState(null);
  const { busy, failure, run } = useRequest();
  const byText = Boolean(settings?.phoneCodes);
  const give = async () => {
    const agreed = await ask(byText
      ? { title: `Text a code to ${customer.name}?`, text: `It goes to ${customer.maskedPhone}. You will not see it.`, yes: 'Text a code', no: 'Not now' }
      : { title: 'Is it really them?', text: `Call ${customer.name} back on the number of this account first. Whoever has the code can get into the account.`, yes: 'I called, make a code', no: 'Not now' });
    if (agreed) await run(async () => setGiven(await api.post(`/api/admin/customers/${customer.id}/login-code`)));
  };
  return (
    <section aria-labelledby="login-help" className={`${CARD} p-5 sm:p-6`}>
      <h2 id="login-help" className="mb-2 text-2xl leading-tight font-extrabold">Cannot log in?</h2>
      <div role="status">
        {given?.code && (
          <div className="mb-3 rounded-3xl bg-peach px-5 py-4">
            <p>Read out this code:</p>
            <p className="font-display text-4xl leading-tight font-extrabold tracking-widest">{given.code.slice(0, 3)} {given.code.slice(3)}</p>
            <p className="mt-1 leading-snug">It works once, for 10 minutes. They enter it under “Forgot your password?” and choose a new password.</p>
          </div>
        )}
        {given && !given.code && <p className="mb-3 rounded-3xl bg-peach px-5 py-4 leading-snug">The code is on its way. They open “Forgot your password?”, press “I already have a code” and choose a new password.</p>}
      </div>
      {!given && <p className="mb-3 text-ink-soft">{byText ? 'We text them a code to choose a new password.' : 'Give them a code by phone to choose a new password.'}</p>}
      <button type="button" aria-disabled={busy} onClick={give} className={OUTLINE}><KeyRound aria-hidden="true" className="size-5 shrink-0" /> {given ? 'Another code' : byText ? 'Text a code' : 'Make a code'}</button>
      <Failure>{failure}</Failure>
    </section>
  );
}

function BlockDialog({ customer, onSaved, onClose }) {
  const { values, formRef, showErrors, field } = useForm({ reason: '' });
  const { busy, failure, run } = useRequest(showErrors);
  const submit = async (event) => {
    event.preventDefault();
    if (!showErrors(values.reason.trim() ? {} : { reason: 'Say why you block this customer.' })) return;
    if (await run(() => api.put(`/api/admin/customers/${customer.id}/block`, values))) onSaved();
  };
  return (
    <FormDialog title={`Block ${customer.name}?`} text="They are logged out and cannot order with this number. Orders that are under way go on, so cancel those yourself if you need to." yes="Block" busy={busy} failure={failure} formRef={formRef} onSubmit={submit} onClose={onClose}>
      <Field label="Reason (only staff see this)" autoComplete="off" maxLength={300} {...field('reason')} />
    </FormDialog>
  );
}

function Blocking({ customer, refresh }) {
  const [asking, setAsking] = useState(false);
  const { busy, failure, run } = useRequest();
  const unblock = async () => {
    if (await run(() => api.delete(`/api/admin/customers/${customer.id}/block`))) refresh();
  };
  return (
    <section aria-labelledby="blocking" className={`${CARD} p-5 sm:p-6`}>
      <h2 id="blocking" className="mb-2 text-2xl leading-tight font-extrabold">{customer.blocked ? 'This customer is blocked' : 'Fake orders or abuse?'}</h2>
      <p className={`mb-3 break-words ${customer.blocked ? '' : 'text-ink-soft'}`}>{customer.blocked ? customer.blockedReason ?? 'No reason was written down.' : 'Blocked customers cannot log in or order.'}</p>
      {customer.blocked
        ? <button type="button" aria-disabled={busy} onClick={unblock} className={OUTLINE}><LockOpen aria-hidden="true" className="size-5 shrink-0" /> Unblock</button>
        : <button type="button" onClick={() => setAsking(true)} className={`${OUTLINE} text-chilli!`}><Ban aria-hidden="true" className="size-5 shrink-0" /> Block…</button>}
      <Failure>{failure}</Failure>
      {asking && <BlockDialog customer={customer} onClose={() => setAsking(false)} onSaved={() => { setAsking(false); refresh(); }} />}
    </section>
  );
}

function Customer({ customer, refresh: refreshCustomer }) {
  const [page, setPage] = useState(0);
  const { data: fresh, error, loading, refresh } = useLive(`/api/admin/orders?customerId=${customer.id}&size=10&page=${page}`);
  const { orders, cancelledOrders: cancelled } = customer;
  const data = useLastData(fresh);
  return (
    <Top
      back={BACK}
      title={customer.name}
      text={
        <p>
          {customer.blocked && <><Badge theme={DARK}>Blocked</Badge> </>}
          {orders > 0 ? `${orders} ${orders === 1 ? 'order' : 'orders'}, ${formatPaise(customer.spentPaise)} spent.` : 'No order yet.'}
          {cancelled > 0 && ` ${cancelled} cancelled.`}
          {` Customer since ${formatDay(customer.joinedAt)}.`}
        </p>
      }
    >
      <div className="mb-5 grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PhoneNumber customer={customer} />
        {!customer.blocked && <LoginHelp customer={customer} />}
        <Blocking customer={customer} refresh={refreshCustomer} />
      </div>
      <section aria-labelledby="orders" className={`${CARD} p-5 sm:p-6`}>
        <h2 id="orders" className="text-2xl leading-tight font-extrabold">Orders</h2>
        {error && <ErrorNotice message={error.message} onRetry={() => refresh()} />}
        {!data && loading && <Loading />}
        {data?.totalItems === 0 && <p className="mt-2">Nothing ordered so far.</p>}
        {data?.totalItems > 0 && (
          <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
            <ul aria-label="Orders" className="divide-y divide-coal/12">
              {data.items.map((order) => <OrderRow key={order.orderNumber} order={order} to={`/admin/orders/${order.orderNumber}`} subtitle={formatStamp(order.placedAt)} />)}
            </ul>
            <Pages data={data} noun="order" onChange={setPage} />
          </div>
        )}
      </section>
    </Top>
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
      {data && <Customer key={customerId} customer={data} refresh={refresh} />}
    </>
  );
}

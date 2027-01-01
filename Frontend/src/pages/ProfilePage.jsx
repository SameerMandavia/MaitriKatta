import { LogOut, MapPin, Pencil, Plus, ReceiptText, Trash2, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AddressFields from '../components/AddressFields.jsx';
import ButtonLink, { buttonClass } from '../components/ButtonLink.jsx';
import ConsentBox from '../components/ConsentBox.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { addressLine, addressOf, EMPTY_ADDRESS, toFormErrors, validateAddress } from '../lib/address.js';
import { api } from '../lib/api.js';
import { formatPhone } from '../lib/format.js';

const MAX_ADDRESSES = 10;
const CARD = 'rounded-[2rem] border border-coal/15 bg-white p-5 sm:p-6';
const LINK = 'inline-flex min-h-11 cursor-pointer items-center gap-1.5 py-1 font-bold underline underline-offset-4';
const BUTTON = `${buttonClass()} cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60`;
const OUTLINE = `${buttonClass('outline')} cursor-pointer`;
const Round = ({ icon: Icon }) => <span className="grid size-10 shrink-0 place-items-center rounded-full bg-peach"><Icon aria-hidden="true" className="size-5" /></span>;
const Failure = ({ children }) => children && <p role="alert" className="font-semibold text-chilli">{children}</p>;

function Details() {
  const { user, userChanged } = useAuth();
  const { values, formRef, showErrors, field } = useForm({ name: user.name });
  const { busy, failure, run } = useRequest(showErrors);
  const [saved, setSaved] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSaved(false);
    if (!showErrors(values.name.trim() ? {} : { name: 'Enter your name.' })) return;
    setSaved(await run(async () => userChanged(await api.patch('/api/account', { name: values.name.trim() }))));
  };

  return (
    <section aria-labelledby="details" className={CARD}>
      <h2 id="details" className="mb-4 flex items-center gap-3 text-2xl leading-tight font-extrabold"><Round icon={UserRound} /> Your details</h2>
      <form ref={formRef} noValidate onSubmit={submit} className="grid gap-4">
        <Field label="Name" autoComplete="name" maxLength={100} {...field('name')} />
        <div>
          <p className="font-display font-bold">Mobile number</p>
          <p className="text-xl">{formatPhone(user.phone ?? '')}</p>
          <p className="text-base">You log in with this number, so it cannot be changed here.</p>
        </div>
        <Failure>{failure}</Failure>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" aria-disabled={busy} className={BUTTON}>Save name</button>
          <p role="status" className="font-semibold">{saved && values.name.trim() === user.name && 'Saved.'}</p>
        </div>
      </form>
    </section>
  );
}

function AddressForm({ saved, onSave, onClose }) {
  const { values, formRef, showErrors, field, checkbox } = useForm({
    label: saved?.label ?? '',
    ...EMPTY_ADDRESS,
    ...(saved && addressOf(saved.address)),
    preferred: false,
  });
  const { busy, failure, run } = useRequest((errors) => showErrors(toFormErrors(errors)));

  const submit = async (event) => {
    event.preventDefault();
    const address = addressOf(values);
    if (!showErrors(validateAddress(address))) return;
    if (await run(() => onSave({ label: values.label, address, preferred: values.preferred }))) onClose();
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5 rounded-[2rem] bg-peach p-5 sm:grid-cols-2 sm:p-6">
      <h3 className="text-2xl leading-tight font-extrabold sm:col-span-2">{saved ? 'Change address' : 'New address'}</h3>
      <div className="sm:col-span-2">
        <Field label="What do you call it? (such as Home or Work)" autoFocus maxLength={50} {...field('label')} />
      </div>
      <AddressFields field={field} />
      {!saved?.preferred && (
        <div className="sm:col-span-2"><ConsentBox {...checkbox('preferred')}>Offer this address first at checkout</ConsentBox></div>
      )}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" aria-disabled={busy} className={BUTTON}>Save address</button>
        <button type="button" onClick={onClose} className={OUTLINE}>Close without saving</button>
        <Failure>{failure}</Failure>
      </div>
    </form>
  );
}

function AddressCard({ saved, onEdit, onPrefer, onDelete }) {
  const [asking, setAsking] = useState(false);
  const { busy, failure, run } = useRequest();
  const name = saved.label ?? saved.address.line1;
  return (
    <li className={`flex flex-col ${CARD}`}>
      <div className="mb-3 flex items-center gap-3">
        <Round icon={MapPin} />
        <h3 className="min-w-0 text-2xl leading-tight font-extrabold break-words">{name}</h3>
      </div>
      <p className="leading-snug break-words">{addressLine(saved.address)}</p>
      {saved.preferred && <p className="mt-3 w-fit rounded-full bg-apricot px-3 font-display font-bold">Offered first at checkout</p>}
      {failure && <p role="alert" className="mt-2 font-semibold text-chilli">{failure}</p>}
      <div className="mt-auto flex flex-wrap gap-x-5 pt-4">
        {asking ? (
          <>
            <p className="w-full font-semibold">Delete this address?</p>
            <button type="button" aria-disabled={busy} autoFocus onClick={() => run(onDelete)} className={LINK}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Yes, delete</button>
            <button type="button" onClick={() => setAsking(false)} className={LINK}>Keep it</button>
          </>
        ) : (
          <>
            <button type="button" onClick={onEdit} aria-label={`Change ${name}`} className={LINK}><Pencil aria-hidden="true" className="size-5 shrink-0" /> Change</button>
            <button type="button" onClick={() => setAsking(true)} aria-label={`Delete ${name}`} className={LINK}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Delete</button>
            {!saved.preferred && <button type="button" aria-disabled={busy} onClick={() => run(onPrefer)} aria-label={`Use first: ${name}`} className={LINK}>Use first</button>}
          </>
        )}
      </div>
    </li>
  );
}

function Addresses() {
  const { sessionEnded } = useAuth();
  const { data, error, loading, retry } = useApi('/api/account/addresses');
  const [changed, setChanged] = useState(null);
  const [editing, setEditing] = useState(null); // the id of an address, or "new"
  const list = changed ?? data;
  useEffect(() => {
    if (error?.status === 401) sessionEnded();
  }, [error, sessionEnded]);

  const path = (id) => `/api/account/addresses/${id}`;
  const close = () => setEditing(null);
  return (
    <section aria-labelledby="addresses">
      <h2 id="addresses" className="mb-4 text-3xl leading-none font-extrabold sm:text-4xl">Saved addresses</h2>
      {error && <ErrorNotice message={error.message} onRetry={retry} />}
      {loading && <div aria-busy="true" aria-label="Loading" className="h-48 animate-pulse rounded-[2rem] bg-peach" />}
      {list?.length === 0 && editing === null && (
        <p className="flex items-center gap-3 rounded-[2rem] border-2 border-dashed border-coal/30 p-5 text-xl leading-snug sm:p-6"><Round icon={MapPin} /> Save an address and checkout takes one tap less.</p>
      )}
      {list && (
        <>
          <ul className="grid gap-5 sm:grid-cols-2">
            {list.map((saved) =>
              editing === saved.id ? (
                <li key={saved.id} className="sm:col-span-2">
                  <AddressForm saved={saved} onClose={close} onSave={async (body) => setChanged(await api.put(path(saved.id), body))} />
                </li>
              ) : (
                <AddressCard
                  key={saved.id}
                  saved={saved}
                  onEdit={() => setEditing(saved.id)}
                  onPrefer={async () => setChanged(await api.put(path(saved.id), { label: saved.label, address: saved.address, preferred: true }))}
                  onDelete={async () => setChanged(await api.delete(path(saved.id)))}
                />
              ),
            )}
          </ul>
          <div className="mt-5">
            {editing === 'new' ? (
              <AddressForm onClose={close} onSave={async (body) => setChanged(await api.post('/api/account/addresses', body))} />
            ) : list.length < MAX_ADDRESSES ? (
              <button type="button" onClick={() => setEditing('new')} className={OUTLINE}><Plus aria-hidden="true" /> Add an address</button>
            ) : (
              <p>You have saved {MAX_ADDRESSES} addresses. Delete one to add another.</p>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function DeleteAccount() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { values, formRef, showErrors, field } = useForm({ password: '' });
  const { busy, failure, run } = useRequest(showErrors);

  const submit = async (event) => {
    event.preventDefault();
    if (!showErrors(values.password ? {} : { password: 'Enter your password.' })) return;
    // The next page ends the session: ending it here would lead to the login page
    if (await run(() => api.post('/api/account/delete', values))) navigate('/account-deleted', { replace: true, state: { deleted: true } });
  };

  return (
    <section aria-labelledby="delete" className="mt-10 max-w-3xl border-t border-coal/15 pt-6 lg:mt-14">
      <h2 id="delete" className="mb-2 text-2xl leading-tight font-extrabold">Delete my account</h2>
      <p>
        We remove your name, number, addresses, messages and review comments. Your past orders stay in our accounts without
        them. This cannot be undone.
      </p>
      {open ? (
        <form ref={formRef} noValidate onSubmit={submit} className="mt-4 grid gap-4">
          <Field label="Your password" type="password" autoFocus autoComplete="current-password" maxLength={200} {...field('password')} />
          <Failure>{failure}</Failure>
          <div className="flex flex-wrap gap-3">
            <button type="submit" aria-disabled={busy} className={`${BUTTON} bg-chilli!`}>Delete my account for good</button>
            <button type="button" onClick={() => setOpen(false)} className={OUTLINE}>Keep my account</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={`${LINK} mt-2 text-chilli`}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Delete my account…</button>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const { user, logOut } = useAuth();
  return (
    <>
      <PageMeta title="Profile" description="Your details and saved addresses." hidden />
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`}>
        <div className="mt-4 flex flex-wrap gap-3">
          <ButtonLink to="/orders" variant="light"><ReceiptText aria-hidden="true" className="size-5 shrink-0" /> My orders</ButtonLink>
          <button type="button" onClick={logOut} className={OUTLINE}><LogOut aria-hidden="true" className="size-5 shrink-0" /> Log out</button>
        </div>
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-6 text-coal sm:px-6 lg:py-10">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <Addresses />
          <Details />
        </div>
        <DeleteAccount />
      </div>
    </>
  );
}

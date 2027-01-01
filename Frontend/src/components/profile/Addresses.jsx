import { BriefcaseBusiness, House, MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from '../../hooks/useForm.js';
import { useRequest } from '../../hooks/useRequest.js';
import { addressLine, addressOf, EMPTY_ADDRESS, toFormErrors, validateAddress } from '../../lib/address.js';
import { api } from '../../lib/api.js';
import { ask } from '../../lib/ask.js';
import AddressFields from '../AddressFields.jsx';
import ConsentBox from '../ConsentBox.jsx';
import ErrorNotice from '../ErrorNotice.jsx';
import Field from '../Field.jsx';
import RowMenu, { ITEM } from '../RowMenu.jsx';
import { BUTTON, CARD, Failure, OUTLINE, Round, TITLE } from './parts.jsx';

const MAX_ADDRESSES = 10;
const URL = '/api/account/addresses';

/** People call their places what they like, so this only knows the common names. */
function iconFor(label) {
  if (/\b(home|house)\b|घर/i.test(label ?? '')) return House;
  return /\b(work|office)\b|ऑफिस/i.test(label ?? '') ? BriefcaseBusiness : MapPin;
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
    <form ref={formRef} noValidate onSubmit={submit} className="my-3 grid gap-5 rounded-3xl bg-peach p-4 sm:grid-cols-2 sm:p-6">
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

function AddressRow({ saved, onEdit, onPrefer, onDelete }) {
  const { failure, run } = useRequest();
  const name = saved.label ?? saved.address.line1;
  const remove = async () => {
    if (await ask({ title: `Delete “${name}”?`, text: addressLine(saved.address), yes: 'Delete address', no: 'Keep it' })) await run(onDelete);
  };
  return (
    <div className="flex items-center gap-3.5 py-3.5">
      <Round icon={iconFor(saved.label)} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="min-w-0 text-xl leading-tight font-bold wrap-break-word">{name}</h3>
          {saved.preferred && <span className="rounded-full bg-apricot px-2.5 font-display font-bold">Used first</span>}
        </div>
        <p className="leading-snug wrap-break-word text-ink-soft">{addressLine(saved.address)}</p>
        <Failure>{failure}</Failure>
      </div>
      <RowMenu name={name} id={`address-${saved.id}`}>
        {(choose) => (
          <>
            {!saved.preferred && <button type="button" onClick={choose(() => run(onPrefer))} className={ITEM}><Star aria-hidden="true" className="size-5 shrink-0" /> Use first at checkout</button>}
            <button type="button" onClick={choose(onEdit)} className={ITEM}><Pencil aria-hidden="true" className="size-5 shrink-0" /> Change</button>
            <button type="button" onClick={choose(remove)} className={`${ITEM} text-chilli`}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Delete</button>
          </>
        )}
      </RowMenu>
    </div>
  );
}

/** `list` is null until it is known. `onChange` gets the new list after each change. */
export default function Addresses({ list, error, loading, retry, onChange }) {
  const [editing, setEditing] = useState(null); // the id of an address, or "new"
  const path = (id) => `${URL}/${id}`;
  const close = () => setEditing(null);
  return (
    <section id="addresses" aria-labelledby="addresses-title" className={`p-5 sm:p-6 ${CARD}`}>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="addresses-title" className={TITLE}>Addresses</h2>
        {list && editing !== 'new' && list.length < MAX_ADDRESSES && (
          <button type="button" aria-label="Add an address" onClick={() => setEditing('new')} className={`${OUTLINE} px-4!`}><Plus aria-hidden="true" className="size-5 shrink-0" /> Add</button>
        )}
      </div>
      {error && <ErrorNotice message={error.message} onRetry={retry} />}
      {loading && <div aria-busy="true" aria-label="Loading your addresses" className="mt-3 h-40 animate-pulse rounded-2xl bg-peach" />}
      {editing === 'new' && <AddressForm onClose={close} onSave={async (body) => onChange(await api.post(URL, body))} />}
      {list?.length === 0 && editing === null && <p className="mt-2 text-xl leading-snug">Save an address and checkout takes one tap less.</p>}
      {list?.length > 0 && (
        <ul className="divide-y divide-coal/12 max-sm:-mb-2">
          {list.map((saved) => (
            <li key={saved.id}>
              {editing === saved.id ? (
                <AddressForm saved={saved} onClose={close} onSave={async (body) => onChange(await api.put(path(saved.id), body))} />
              ) : (
                <AddressRow
                  saved={saved}
                  onEdit={() => setEditing(saved.id)}
                  onPrefer={async () => onChange(await api.put(path(saved.id), { label: saved.label, address: saved.address, preferred: true }))}
                  onDelete={async () => onChange(await api.delete(path(saved.id)))}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {list?.length >= MAX_ADDRESSES && <p className="mt-3">You have saved {MAX_ADDRESSES} addresses. Delete one to add another.</p>}
    </section>
  );
}

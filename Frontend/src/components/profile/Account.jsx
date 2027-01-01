import { ChevronDown, ChevronRight, LogOut, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import { useRequest } from '../../hooks/useRequest.js';
import { api } from '../../lib/api.js';
import { formatPhone } from '../../lib/format.js';
import { showToast } from '../../lib/toast.js';
import Field from '../Field.jsx';
import { BUTTON, CARD, Failure, OUTLINE, Round, TITLE } from './parts.jsx';

const ROW = 'flex min-h-16 w-full cursor-pointer items-center gap-3.5 rounded-2xl px-2 py-2.5 text-left hover:bg-peach';

const Label = ({ icon, title, text }) => (
  <>
    <Round icon={icon} />
    <span className="min-w-0 flex-1">
      <span className="block font-display text-xl leading-tight font-bold">{title}</span>
      {text && <span className="block leading-snug text-ink-soft">{text}</span>}
    </span>
  </>
);

/** A row that opens what is below it. */
function Opener({ id, open, onToggle, className = '', children, ...label }) {
  return (
    <li>
      <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={onToggle} className={`${ROW} ${className}`}>
        <Label {...label} />
        <ChevronDown aria-hidden="true" className={`size-5 shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div id={id} className="px-2 pt-2 pb-5">{children}</div>}
    </li>
  );
}

function DetailsForm({ onClose }) {
  const { user, userChanged } = useAuth();
  const { values, formRef, showErrors, field } = useForm({ name: user.name });
  const { busy, failure, run } = useRequest(showErrors);

  const submit = async (event) => {
    event.preventDefault();
    if (!showErrors(values.name.trim() ? {} : { name: 'Enter your name.' })) return;
    if (!(await run(async () => userChanged(await api.patch('/api/account', { name: values.name.trim() }))))) return;
    showToast({ text: 'Your name is saved.' });
    onClose();
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="grid gap-4">
      <Field label="Name" autoFocus autoComplete="name" maxLength={100} {...field('name')} />
      <div>
        <p className="font-display font-bold">Mobile number</p>
        <p className="text-xl">{formatPhone(user.phone ?? '')}</p>
        <p className="text-base">You log in with this number, so it cannot be changed here.</p>
      </div>
      <Failure>{failure}</Failure>
      <div className="flex flex-wrap gap-3">
        <button type="submit" aria-disabled={busy} className={BUTTON}>Save name</button>
        <button type="button" onClick={onClose} className={OUTLINE}>Close</button>
      </div>
    </form>
  );
}

function DeleteForm({ onClose }) {
  const navigate = useNavigate();
  const { values, formRef, showErrors, field } = useForm({ password: '' });
  const { busy, failure, run } = useRequest(showErrors);

  const submit = async (event) => {
    event.preventDefault();
    if (!showErrors(values.password ? {} : { password: 'Enter your password.' })) return;
    // The next page ends the session: ending it here would lead to the login page
    if (await run(() => api.post('/api/account/delete', values))) navigate('/account-deleted', { replace: true, state: { deleted: true } });
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="grid gap-4">
      <p>
        We remove your name, number, addresses, messages and review comments. Your past orders stay in our accounts without
        them. This cannot be undone.
      </p>
      <Field label="Your password" type="password" autoFocus autoComplete="current-password" maxLength={200} {...field('password')} />
      <Failure>{failure}</Failure>
      <div className="flex flex-wrap gap-3">
        <button type="submit" aria-disabled={busy} className={`${BUTTON} bg-chilli!`}>Delete my account for good</button>
        <button type="button" onClick={onClose} className={OUTLINE}>Keep my account</button>
      </div>
    </form>
  );
}

/** What is needed less often. `open` is the row that is open: "details", "delete" or null. */
export default function Account({ open, setOpen }) {
  const { logOut } = useAuth();
  const close = () => setOpen(null);
  const opener = (id) => ({ id, open: open === id, onToggle: () => setOpen(open === id ? null : id) });
  return (
    <section aria-labelledby="account" className={`p-5 sm:p-6 ${CARD}`}>
      <h2 id="account" className={`mb-2 ${TITLE}`}>Account</h2>
      <ul className="-mx-2 divide-y divide-coal/12">
        <Opener {...opener('details')} icon={UserRound} title="My details" text="Change your name"><DetailsForm onClose={close} /></Opener>
        <li>
          <Link to="/policies/privacy" className={ROW}><Label icon={ShieldCheck} title="Privacy" text="How we use your details" /><ChevronRight aria-hidden="true" className="size-5 shrink-0" /></Link>
        </li>
        <li><button type="button" onClick={logOut} className={ROW}><Label icon={LogOut} title="Log out" /></button></li>
        <Opener {...opener('delete')} icon={Trash2} title="Delete my account" className="text-chilli"><DeleteForm onClose={close} /></Opener>
      </ul>
    </section>
  );
}

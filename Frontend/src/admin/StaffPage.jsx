import { BriefcaseBusiness, History, KeyRound, Power, PowerOff, ShieldCheck, ShieldOff, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DishPlate } from '../components/DishPlate.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatDay } from '../lib/format.js';
import { paginate } from '../lib/paginate.js';
import { ROLES } from '../lib/roles.js';
import { newPasswordError } from '../lib/validation.js';
import { CARD, LINK, OUTLINE, SAVE } from './buttons.js';
import { Failure, Loading, Message } from './parts.jsx';
import Pages from '../components/Pages.jsx';
import RolePicker from './RolePicker.jsx';
import RowMenu, { ITEM } from '../components/RowMenu.jsx';
import { SettingsFrame } from './SettingsFrame.jsx';
import { TwoStepOff, TwoStepSetup } from './TwoStep.jsx';

const URL = '/api/admin/staff';

const passwordError = (password) => {
  const error = newPasswordError(password, 12);
  return error && { password: error };
};
const ownError = (password) => !password && { yourPassword: 'Enter your own password.' };

const OwnPassword = ({ label, field }) => <Field label={label} type="password" autoComplete="current-password" maxLength={200} {...field('yourPassword')} />;

function PasswordForm({ person, isMe, onDone, onClose }) {
  const { values, formRef, showErrors, field } = useForm({ yourPassword: '', password: '', again: '' });
  const { busy, failure, run } = useRequest(showErrors);
  const submit = async (event) => {
    event.preventDefault();
    const { yourPassword, password, again } = values;
    const valid = showErrors({
      ...ownError(yourPassword),
      ...passwordError(password),
      ...(isMe && !passwordError(password) && again !== password && { again: 'This is not the same password.' }),
    });
    if (valid && (await run(() => api.put(`${URL}/${person.id}/password`, { password, yourPassword })))) onDone();
  };
  return (
    <form ref={formRef} noValidate onSubmit={submit} aria-label={`New password for ${person.name}`} className="mt-5 grid gap-4 rounded-3xl bg-linen p-5">
      <OwnPassword label={isMe ? 'Your password now' : 'Your own password'} field={field} />
      {isMe ? (
        <>
          <Field label="New password" hint="At least 12 characters." type="password" autoComplete="new-password" maxLength={72} {...field('password')} />
          <Field label="New password again" type="password" autoComplete="new-password" maxLength={72} {...field('again')} />
        </>
      ) : (
        <Field label="New password" hint={`At least 12 characters. You can read it here, to pass it on to ${person.name}.`} autoComplete="off" spellCheck={false} autoCapitalize="none" maxLength={72} {...field('password')} />
      )}
      <Failure>{failure}</Failure>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="submit" aria-disabled={busy} className={SAVE}>Save password</button>
        <button type="button" onClick={onClose} className={LINK}>Keep the old one</button>
      </div>
    </form>
  );
}

function RoleForm({ person, onDone, onClose }) {
  const { values, formRef, showErrors, field } = useForm({ role: person.role });
  const { busy, failure, run } = useRequest(showErrors);
  const submit = async (event) => {
    event.preventDefault();
    if (await run(() => api.put(`${URL}/${person.id}/role`, { role: values.role }))) await onDone(values.role);
  };
  return (
    <form ref={formRef} noValidate onSubmit={submit} aria-label={`New role for ${person.name}`} className="mt-5 grid gap-4 rounded-3xl bg-linen p-5">
      <RolePicker {...field('role')} name={`role-${person.id}`} />
      <p>{person.name} is logged out, and sees the new pages after logging in again.</p>
      <Failure>{failure}</Failure>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="submit" aria-disabled={busy || values.role === person.role} disabled={values.role === person.role} className={`${SAVE} disabled:opacity-60`}>Save role</button>
        <button type="button" onClick={onClose} className={LINK}>Keep it as it is</button>
      </div>
    </form>
  );
}

function Person({ person, isMe, owner, refresh, say }) {
  const [open, setOpen] = useState(null); // 'role', 'password', 'off', 'two-step' or 'two-step-off'
  const { busy, failure, run } = useRequest();
  const setEnabled = async (enabled) => {
    if (await run(() => api.put(`${URL}/${person.id}/enabled`, { enabled }))) {
      setOpen(null);
      say(enabled ? `${person.name} can log in again.` : `${person.name} is logged out and cannot log in any more.`);
    }
    await refresh();
  };
  return (
    <li className={`${CARD} p-5 sm:p-6`}>
      <div className="flex items-start gap-4">
        <DishPlate dish={person} className={`size-14 ${person.enabled ? '' : 'grayscale'}`} />
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl leading-tight font-extrabold break-words">{person.name}</h2>
          <p className="break-all">{person.email}</p>
        </div>
        <RowMenu name={person.name} id={`staff-${person.id}`}>
          {(choose) => (
            <>
              {isMe && !person.twoStep && <button type="button" onClick={choose(() => setOpen('two-step'))} className={ITEM}><ShieldCheck aria-hidden="true" className="size-5 shrink-0" /> Add a second step</button>}
              {person.enabled && person.twoStep && <button type="button" onClick={choose(() => setOpen('two-step-off'))} className={ITEM}><ShieldOff aria-hidden="true" className="size-5 shrink-0" /> Remove second step</button>}
              {!isMe && <button type="button" onClick={choose(() => setOpen('role'))} className={ITEM}><BriefcaseBusiness aria-hidden="true" className="size-5 shrink-0" /> Change role</button>}
              {owner && <Link to={`/admin/settings/activity?who=${person.id}`} className={ITEM}><History aria-hidden="true" className="size-5 shrink-0" /> Activity</Link>}
              {person.enabled && !isMe && <button type="button" onClick={choose(() => setOpen('off'))} className={`${ITEM} text-chilli`}><PowerOff aria-hidden="true" className="size-5 shrink-0" /> Switch off</button>}
            </>
          )}
        </RowMenu>
      </div>
      <p className="mt-3"><span className="rounded-full bg-peach px-3 py-1 font-display font-bold">{ROLES[person.role]?.label ?? 'Staff'}</span></p>
      <p className="mt-2 font-semibold">{!person.enabled ? 'Switched off, cannot log in' : isMe ? 'This is you' : `Works here since ${formatDay(person.createdAt)}`}</p>
      {person.enabled && <p>{person.twoStep ? 'Logs in with a password and a code' : 'Logs in with only a password'}</p>}
      {failure && <p role="alert" className="mt-3 font-semibold text-chilli">{failure}</p>}
      {open === 'role' && <RoleForm person={person} onClose={() => setOpen(null)} onDone={async (role) => { setOpen(null); say(`${person.name} now has the role ${ROLES[role].label}.`); await refresh(); }} />}
      {open === 'password' && (
        <PasswordForm person={person} isMe={isMe} onClose={() => setOpen(null)} onDone={() => { setOpen(null); say(isMe ? 'Your password was changed. Other devices are logged out.' : `${person.name} has a new password. Please pass it on in person.`); }} />
      )}
      {open === 'two-step' && <TwoStepSetup email={person.email} onOn={refresh} onClose={() => setOpen(null)} onDone={() => { setOpen(null); say('Your login now has a second step. Your other devices are logged out.'); }} />}
      {open === 'two-step-off' && (
        <TwoStepOff person={person} isMe={isMe} onClose={() => setOpen(null)} onDone={async () => { setOpen(null); say(isMe ? 'Your login has no second step any more.' : `${person.name} can log in with only the password.`); await refresh(); }} />
      )}
      {open === 'off' && (
        <div className="mt-4">
          <p className="mb-3">{person.name} is logged out at once, on every device. You can undo this.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="button" autoFocus aria-disabled={busy} onClick={() => setEnabled(false)} className={`${SAVE} bg-chilli!`}><PowerOff aria-hidden="true" className="size-5 shrink-0" /> Yes, switch off</button>
            <button type="button" onClick={() => setOpen(null)} className={LINK}>Leave it on</button>
          </div>
        </div>
      )}
      {!open && (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          {person.enabled
            ? <button type="button" aria-label={isMe ? undefined : `New password for ${person.name}`} onClick={() => setOpen('password')} className={OUTLINE}><KeyRound aria-hidden="true" className="size-5 shrink-0" /> {isMe ? 'Change my password' : 'New password'}</button>
            : <button type="button" aria-label={`Switch on: ${person.name}`} aria-disabled={busy} onClick={() => setEnabled(true)} className={OUTLINE}><Power aria-hidden="true" className="size-5 shrink-0" /> Switch on</button>}
        </div>
      )}
    </li>
  );
}

function AddPerson({ onAdded, onClose }) {
  const { values, formRef, showErrors, field } = useForm({ name: '', email: '', role: '', password: '', yourPassword: '' });
  const { busy, failure, run } = useRequest(showErrors);
  const submit = async (event) => {
    event.preventDefault();
    const { name, email, role, password, yourPassword } = values;
    const valid = showErrors({
      ...(!name.trim() && { name: 'Enter a name.' }),
      ...(!/^\S+@\S+\.\S+$/.test(email.trim()) && { email: 'Enter an email address.' }),
      ...(!role && { role: 'Choose what this person does.' }),
      ...passwordError(password),
      ...ownError(yourPassword),
    });
    if (valid) await run(async () => onAdded(await api.post(URL, { name: name.trim(), email: email.trim(), role, password, yourPassword })));
  };
  return (
    <form ref={formRef} noValidate onSubmit={submit} aria-labelledby="add" className="mt-5 grid max-w-4xl gap-5 rounded-3xl border border-coal/12 bg-white p-5 sm:grid-cols-2 sm:p-6">
      <div className="sm:col-span-2">
        <h2 id="add" className="text-2xl leading-tight font-extrabold">New staff account</h2>
      </div>
      <Field label="Name" autoFocus autoComplete="off" maxLength={100} {...field('name')} />
      <Field label="Email" hint="They log in with this. It cannot be changed later." type="email" autoComplete="off" maxLength={190} {...field('email')} />
      <div className="sm:col-span-2"><RolePicker {...field('role')} /></div>
      <Field label="First password" hint="At least 12 characters. Pass it on in person, and ask them to change it." autoComplete="off" spellCheck={false} autoCapitalize="none" maxLength={72} {...field('password')} />
      <OwnPassword label="Your own password" field={field} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:col-span-2">
        <button type="submit" aria-disabled={busy} className={SAVE}>Add account</button>
        <button type="button" onClick={onClose} className={LINK}>Close without adding</button>
        <Failure>{failure}</Failure>
      </div>
    </form>
  );
}

export default function StaffPage() {
  const { user } = useAuth();
  const { data, error, loading, refresh } = useLive(URL);
  const [message, setMessage] = useState(null);
  const [adding, setAdding] = useState(false);
  const owner = user.role === 'ADMIN';
  const working = data?.filter((person) => person.enabled).length;
  const isMe = (person) => person.id === user.id;
  const [page, setPage] = useState(0);
  const shown = paginate((data ?? []).toSorted((a, b) => isMe(b) - isMe(a) || b.enabled - a.enabled), page, 10);
  return (
    <>
      <PageMeta title="Staff" description="Who can use this dashboard." />
      <SettingsFrame
        title={!owner ? 'My login' : !data ? 'Staff' : working === 1 ? 'Only you can log in' : `${working} people can log in`}
        text={owner && working === 1 && 'Add a second account, so that somebody can give you a new password if you ever forget yours.'}
      >
        <Message>{message}</Message>
        {error && <div className="mb-6"><ErrorNotice message={error.message} onRetry={() => refresh()} /></div>}
        {loading && <Loading />}
        {data && (
          <>
            <div>
            <ul aria-label="Staff" className="grid items-start gap-5 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {shown.items.map((person) => <Person key={person.id} person={person} isMe={isMe(person)} owner={owner} refresh={refresh} say={setMessage} />)}
            </ul>
            {owner && <Pages data={shown} noun="account" onChange={setPage} />}
            </div>
            {owner && (adding ? (
              <AddPerson
                onClose={() => setAdding(false)}
                onAdded={async ({ name, email }) => {
                  setAdding(false);
                  setMessage(`${name} can now log in with ${email} and the password you chose.`);
                  await refresh();
                }}
              />
            ) : (
              <button type="button" onClick={() => { setAdding(true); setMessage(null); }} className={`${OUTLINE} mt-5`}><UserPlus aria-hidden="true" className="size-5 shrink-0" /> Add a staff account</button>
            ))}
          </>
        )}
      </SettingsFrame>
    </>
  );
}

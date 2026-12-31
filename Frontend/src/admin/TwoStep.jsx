import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { encode } from 'uqr';
import Field from '../components/Field.jsx';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { LINK, OUTLINE, SAVE } from './buttons.js';
import { Failure } from './parts.jsx';

const URL = '/api/admin/staff';
const BOX = 'mt-5 grid gap-4 rounded-3xl bg-white p-5 text-maroon-deep';
const OwnPassword = ({ field }) => <Field label="Your own password" type="password" autoFocus autoComplete="current-password" maxLength={200} {...field('yourPassword')} />;
const needsPassword = ({ yourPassword }) => (yourPassword ? {} : { yourPassword: 'Enter your own password.' });

/** What authenticator apps read from the picture. */
export const appLink = (secret, email) => `otpauth://totp/${encodeURIComponent(`Maitri Katta:${email}`)}?secret=${secret}&issuer=${encodeURIComponent('Maitri Katta')}`;

function QrCode({ text }) {
  const { data, size } = encode(text, { border: 2 });
  const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return <svg role="img" aria-label="QR code for the app" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="w-full max-w-56 rounded-2xl bg-white"><path d={path} fill="black" /></svg>;
}

function RecoveryCodes({ codes, onDone }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(codes.join('\n')).then(() => setCopied(true), () => {});
  return (
    <div className={BOX}>
      <h3 className="text-2xl leading-none font-extrabold">Write these down now</h3>
      <p>The second step is on. If you ever lose your phone, each of these codes lets you in once. We cannot show them again.</p>
      <ul aria-label="Recovery codes" className="grid gap-x-6 gap-y-1 text-lg font-semibold tabular-nums sm:grid-cols-2">{codes.map((code) => <li key={code}>{code}</li>)}</ul>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={onDone} className={SAVE}>I have them</button>
        {navigator.clipboard && <button type="button" onClick={copy} className={OUTLINE}>{copied ? <Check aria-hidden="true" className="size-5" /> : <Copy aria-hidden="true" className="size-5" />} {copied ? 'Copied' : 'Copy them'}</button>}
      </div>
    </div>
  );
}

/** Sets up the second step of your own login: password, then the app, then the recovery codes. */
export function TwoStepSetup({ email, onOn, onDone, onClose }) {
  const { values, formRef, showErrors, field } = useForm({ yourPassword: '', code: '' });
  const { busy, failure, run } = useRequest(showErrors);
  const [secret, setSecret] = useState(null);
  const [codes, setCodes] = useState(null);
  if (codes) return <RecoveryCodes codes={codes} onDone={onDone} />;

  const submit = async (event) => {
    event.preventDefault();
    if (!secret) {
      if (showErrors(needsPassword(values))) await run(async () => setSecret((await api.post(`${URL}/me/two-step`, { yourPassword: values.yourPassword })).secret));
      return;
    }
    if (!showErrors(values.code.trim() ? {} : { code: 'Enter the 6 digits from the app.' })) return;
    await run(async () => {
      try {
        setCodes((await api.post(`${URL}/me/two-step/confirm`, { code: values.code })).recoveryCodes);
        onOn();
      } catch (error) {
        if (error.code !== 'WRONG_CODE') throw error;
        showErrors({ code: error.message }); // a 401, but the session is fine
      }
    });
  };
  return (
    <form ref={formRef} noValidate onSubmit={submit} aria-label="Second step for logging in" className={BOX}>
      {!secret ? (
        <>
          <p>After your password you will enter a code from an app on your phone. A stolen password is then useless on its own.</p>
          <OwnPassword field={field} />
        </>
      ) : (
        <>
          <p>1. Get an authenticator app, such as Google Authenticator or Microsoft Authenticator.</p>
          <div>
            <p className="mb-3">2. Scan this with the app, or type in the key.</p>
            <QrCode text={appLink(secret, email)} />
            <p className="mt-2 font-semibold break-words">{secret.match(/.{4}/g).join(' ')}</p>
          </div>
          <Field label="3. The 6 digits that the app shows" inputMode="numeric" autoFocus autoComplete="one-time-code" maxLength={8} {...field('code')} />
        </>
      )}
      <Failure>{failure}</Failure>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="submit" aria-disabled={busy} className={SAVE}>{secret ? 'Switch it on' : 'Continue'}</button>
        <button type="button" onClick={onClose} className={LINK}>Not now</button>
      </div>
    </form>
  );
}

/** For yourself, or for somebody who lost their phone. */
export function TwoStepOff({ person, isMe, onDone, onClose }) {
  const { values, formRef, showErrors, field } = useForm({ yourPassword: '' });
  const { busy, failure, run } = useRequest(showErrors);
  const submit = async (event) => {
    event.preventDefault();
    if (showErrors(needsPassword(values)) && (await run(() => api.post(`${URL}/${person.id}/two-step/off`, values)))) onDone();
  };
  return (
    <form ref={formRef} noValidate onSubmit={submit} aria-label={`Remove the second step of ${person.name}`} className={BOX}>
      <p>{isMe ? 'Your password alone is then enough to log in.' : `Do this when ${person.name} lost their phone. Their password alone is then enough, until they set it up again.`}</p>
      <OwnPassword field={field} />
      <Failure>{failure}</Failure>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="submit" aria-disabled={busy} className={SAVE}>Remove the second step</button>
        <button type="button" onClick={onClose} className={LINK}>Keep it</button>
      </div>
    </form>
  );
}

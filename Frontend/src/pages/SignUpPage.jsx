import { flushSync } from 'react-dom';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import ConsentBox from '../components/ConsentBox.jsx';
import Field from '../components/Field.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import PhoneCodeField from '../components/PhoneCodeField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { usePhoneCode } from '../hooks/usePhoneCode.js';
import { useRequest } from '../hooks/useRequest.js';
import { CODE_ERROR, isCode, isIndianMobile, newPasswordError, PHONE_ERROR } from '../lib/validation.js';

function validate({ name, phone, password, consent }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Enter your name.';
  if (!isIndianMobile(phone)) errors.phone = PHONE_ERROR;
  const passwordError = newPasswordError(password);
  if (passwordError) errors.password = passwordError;
  if (!consent) errors.consent = 'Please accept the terms and privacy policy.';
  return errors;
}

export default function SignUpPage() {
  const { user, signUp } = useAuth();
  const { settings } = useSite();
  const { state } = useLocation();
  const { values, formRef, showErrors, field, checkbox } = useForm({ name: '', phone: '', password: '', consent: false, code: '' });
  const code = usePhoneCode('SIGN_UP');
  const { busy, failure, run } = useRequest(showErrors);
  if (user) return <Navigate to={state?.from ?? '/menu'} replace />;

  const send = () => run(() => code.send(values.phone));
  const signUpWithCode = async () => {
    try {
      await signUp(values);
    } catch (error) {
      // An error about something on the first step can only be seen there
      if (Object.keys(error.fieldErrors ?? {}).some((name) => name !== 'code')) flushSync(code.goBack);
      throw error;
    }
  };
  const submit = async (event) => {
    event.preventDefault();
    if (code.sentTo) {
      if (showErrors(isCode(values.code) ? {} : { code: CODE_ERROR })) await run(signUpWithCode);
      return;
    }
    if (!showErrors(validate(values))) return;
    if (settings?.phoneCodes) await send();
    else await run(() => signUp({ ...values, code: undefined }));
  };

  return (
    <>
      <PageMeta title="Create an account" description="Create an account to order." hidden />
      <PageHeader title={code.sentTo ? 'Check your phone' : 'Create an account'} />
      <div className="mx-auto max-w-xl px-4 py-10 text-maroon-deep sm:px-6">
        <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5">
          {code.sentTo ? (
            <PhoneCodeField code={code} intro={`We sent a code to ${code.sentTo}.`} onAgain={send} {...field('code')} />
          ) : (
            <>
              <Field label="Name" autoComplete="name" maxLength={100} {...field('name')} />
              <Field label="Mobile number" hint={settings?.phoneCodes ? 'We send a code to this number to check it.' : undefined} type="tel" autoComplete="tel" maxLength={20} {...field('phone')} />
              <Field label="Password (at least 8 characters)" type="password" autoComplete="new-password" maxLength={72} {...field('password')} />
              <ConsentBox {...checkbox('consent')}>
                I accept the <Link to="/policies/terms" target="_blank">Terms & Conditions</Link> and
                the <Link to="/policies/privacy" target="_blank">Privacy Policy</Link>.
              </ConsentBox>
            </>
          )}
          <div ref={code.robotRef} className="empty:hidden" />
          {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
          <button type="submit" aria-disabled={busy} className={`${buttonClass()} cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60`}>
            {busy ? 'One moment…' : settings?.phoneCodes && !code.sentTo ? 'Text me a code' : 'Create account'}
          </button>
        </form>
        <p className="mt-6 text-xl">
          Already have one? <Link to="/login" state={state} className="font-bold underline underline-offset-4">Log in</Link>
        </p>
      </div>
    </>
  );
}

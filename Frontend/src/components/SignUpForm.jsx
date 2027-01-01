import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { CODE_ERROR, isCode, isIndianMobile, newPasswordError, PHONE_ERROR } from '../lib/validation.js';
import { buttonClass } from './ButtonLink.jsx';
import ConsentBox from './ConsentBox.jsx';
import Field from './Field.jsx';
import PasswordLength from './PasswordLength.jsx';
import PhoneCodeField from './PhoneCodeField.jsx';
import PhoneInput from './PhoneInput.jsx';

function validate({ name, phone, password, consent }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Enter your name.';
  if (!isIndianMobile(phone)) errors.phone = PHONE_ERROR;
  const passwordError = newPasswordError(password);
  if (passwordError) errors.password = passwordError;
  if (!consent) errors.consent = 'Please accept the terms and privacy policy.';
  return errors;
}

/** A new customer. `code` comes from usePhoneCode('SIGN_UP'): whoever shows this form also says when a code is on its way. */
export default function SignUpForm({ code }) {
  const { signUp } = useAuth();
  const { settings } = useSite();
  const { values, formRef, showErrors, field, checkbox } = useForm({ name: '', phone: '', password: '', consent: false, code: '' });
  const { busy, failure, run } = useRequest(showErrors);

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
    <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5">
      {code.sentTo ? (
        <PhoneCodeField code={code} intro={`We sent a code to ${code.sentTo}.`} onAgain={send} {...field('code')} />
      ) : (
        <>
          <Field label="Your name" autoComplete="name" maxLength={100} {...field('name')} />
          <Field label="Mobile number" hint={settings?.phoneCodes ? 'We send a code to this number to check it.' : undefined} as={PhoneInput} autoComplete="tel-national" maxLength={20} {...field('phone')} />
          <Field label="Password" hint={<PasswordLength password={values.password} />} type="password" autoComplete="new-password" maxLength={72} {...field('password')} />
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
  );
}

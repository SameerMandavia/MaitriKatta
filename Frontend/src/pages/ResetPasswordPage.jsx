import { Phone } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import AuthPage, { WITH_AN_ACCOUNT } from '../components/AuthPage.jsx';
import { buttonClass } from '../components/ButtonLink.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import PasswordLength from '../components/PasswordLength.jsx';
import PhoneCodeField from '../components/PhoneCodeField.jsx';
import PhoneInput from '../components/PhoneInput.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { usePhoneCode } from '../hooks/usePhoneCode.js';
import { useRequest } from '../hooks/useRequest.js';
import { formatPhone } from '../lib/format.js';
import { CODE_ERROR, isCode, isIndianMobile, newPasswordError, PHONE_ERROR } from '../lib/validation.js';

const LINK = 'inline-flex min-h-11 cursor-pointer items-center font-bold underline underline-offset-4';

/** A customer who forgot the password proves the phone number and chooses a new one. Without text messages, staff give the code. */
export default function ResetPasswordPage() {
  const { user, resetPassword } = useAuth();
  const { state } = useLocation();
  const { settings } = useSite();
  const [hasCode, setHasCode] = useState(false);
  const { values, formRef, showErrors, field } = useForm({ phone: '', code: '', password: '' });
  const code = usePhoneCode('PASSWORD_RESET');
  const { busy, failure, run } = useRequest(showErrors);
  if (user) return <Navigate to={state?.from ?? '/menu'} replace />;

  const byCall = settings?.phoneCodes === false;
  const restaurantPhone = settings?.restaurantPhone;
  const entering = byCall || hasCode || Boolean(code.sentTo); // the code and the new password
  const send = () => run(() => code.send(values.phone));
  const submit = async (event) => {
    event.preventDefault();
    const phone = !isIndianMobile(values.phone) && { phone: PHONE_ERROR };
    if (!entering) {
      if (showErrors({ ...phone })) await send();
      return;
    }
    const password = newPasswordError(values.password);
    const valid = showErrors({
      ...phone,
      ...(!isCode(values.code) && { code: CODE_ERROR }),
      ...(password && { password }),
    });
    if (valid) await run(() => resetPassword(values));
  };

  return (
    <>
      <PageMeta title="New password" description="Choose a new password." hidden />
      <AuthPage
        title={code.sentTo ? 'Check your phone' : 'Forgot your password?'}
        intro={byCall ? 'Call us and we give you a code. With it you choose a new password.' : !entering && 'We send a code to your mobile number. With it you choose a new password.'}
        reasons={WITH_AN_ACCOUNT}
        below={<Link to="/login" state={state} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Back to log in</Link>}
      >
        <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5">
          {byCall && restaurantPhone && <a href={`tel:${restaurantPhone}`} className={`${buttonClass('outline')} justify-self-start`}><Phone aria-hidden="true" className="size-5 shrink-0" /> {formatPhone(restaurantPhone)}</a>}
          {code.sentTo ? (
            <PhoneCodeField code={code} intro={`If ${code.sentTo} has an account, a code is on its way.`} onAgain={send} {...field('code')} />
          ) : (
            <Field label="Mobile number" as={PhoneInput} autoComplete="tel-national" maxLength={20} {...field('phone')} />
          )}
          {entering && !code.sentTo && <Field label="Your code" hint="6 digits. It works for 10 minutes." inputMode="numeric" autoComplete="one-time-code" maxLength={8} {...field('code')} />}
          {entering && <Field label="New password" hint={<PasswordLength password={values.password} />} type="password" autoComplete="new-password" maxLength={72} {...field('password')} />}
          <div ref={code.robotRef} className="empty:hidden" />
          {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
          <button type="submit" aria-disabled={busy} className={`${buttonClass()} cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60`}>
            {busy ? 'One moment…' : entering ? 'Save and log in' : 'Text me a code'}
          </button>
          {!byCall && !code.sentTo && <button type="button" onClick={() => setHasCode(!hasCode)} className={`${LINK} -my-2 justify-self-start`}>{hasCode ? 'I have no code yet' : 'I already have a code'}</button>}
        </form>
      </AuthPage>
    </>
  );
}

import { Link, Navigate, useLocation } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import Field from '../components/Field.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import PhoneCodeField from '../components/PhoneCodeField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { usePhoneCode } from '../hooks/usePhoneCode.js';
import { useRequest } from '../hooks/useRequest.js';
import { CODE_ERROR, isCode, isIndianMobile, newPasswordError, PHONE_ERROR } from '../lib/validation.js';

/** A customer who forgot the password proves the phone number and chooses a new one. */
export default function ResetPasswordPage() {
  const { user, resetPassword } = useAuth();
  const { state } = useLocation();
  const { values, formRef, showErrors, field } = useForm({ phone: '', code: '', password: '' });
  const code = usePhoneCode('PASSWORD_RESET');
  const { busy, failure, run } = useRequest(showErrors);
  if (user) return <Navigate to={state?.from ?? '/menu'} replace />;

  const send = () => run(() => code.send(values.phone));
  const submit = async (event) => {
    event.preventDefault();
    if (!code.sentTo) {
      if (showErrors(isIndianMobile(values.phone) ? {} : { phone: PHONE_ERROR })) await send();
      return;
    }
    const password = newPasswordError(values.password);
    const valid = showErrors({
      ...(!isCode(values.code) && { code: CODE_ERROR }),
      ...(password && { password }),
    });
    if (valid) await run(() => resetPassword(values));
  };

  return (
    <>
      <PageMeta title="New password" description="Choose a new password." hidden />
      <PageHeader title={code.sentTo ? 'Check your phone' : 'Forgot your password?'}>
        {!code.sentTo && <p className="mt-3 text-xl">We send a code to your mobile number. With it you choose a new password.</p>}
      </PageHeader>
      <div className="mx-auto max-w-xl px-4 py-10 text-maroon-deep sm:px-6">
        <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5">
          {code.sentTo ? (
            <>
              <PhoneCodeField code={code} intro={`If ${code.sentTo} has an account, a code is on its way.`} onAgain={send} {...field('code')} />
              <Field label="New password (at least 8 characters)" type="password" autoComplete="new-password" maxLength={72} {...field('password')} />
            </>
          ) : (
            <Field label="Mobile number" type="tel" autoComplete="tel" maxLength={20} {...field('phone')} />
          )}
          <div ref={code.robotRef} className="empty:hidden" />
          {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
          <button type="submit" aria-disabled={busy} className={`${buttonClass()} cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60`}>
            {busy ? 'One moment…' : code.sentTo ? 'Save and log in' : 'Text me a code'}
          </button>
        </form>
        <p className="mt-6 text-xl">
          <Link to="/login" state={state} className="font-bold underline underline-offset-4">Back to log in</Link>
        </p>
      </div>
    </>
  );
}

import { LogIn } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { buttonClass } from './ButtonLink.jsx';
import Field from './Field.jsx';
import PhoneInput from './PhoneInput.jsx';

/** Customers log in with a mobile number, `staff` with an email address and maybe a second step. `children` go above the button. */
export default function LoginForm({ staff = false, children }) {
  const { logIn } = useAuth();
  const { values, formRef, showErrors, field } = useForm({ login: '', password: '', code: '' });
  const [failure, setFailure] = useState(null);
  const [sending, setSending] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setFailure(null);
    const valid = showErrors({
      ...(!values.login.trim() && { login: staff ? 'Enter your email.' : 'Enter your mobile number.' }),
      ...(!values.password && { password: 'Enter your password.' }),
      ...(needsCode && !values.code.trim() && { code: 'Enter the code from your app.' }),
    });
    if (!valid) return;
    setSending(true);
    try {
      await logIn(values.login.trim(), values.password, values.code.trim() || undefined);
    } catch (error) {
      if (error.code === 'CODE_NEEDED') setNeedsCode(true);
      else setFailure(error.message);
      setSending(false);
    }
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5">
      {staff
        ? <Field label="Email" type="email" autoComplete="username" maxLength={190} {...field('login')} />
        : <Field label="Mobile number" as={PhoneInput} autoComplete="username" maxLength={20} {...field('login')} />}
      <Field label="Password" type="password" autoComplete="current-password" maxLength={200} {...field('password')} />
      {needsCode && (
        <Field label="Code from your authenticator app" hint="No phone at hand? Enter one of your recovery codes." autoFocus autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} maxLength={40} {...field('code')} />
      )}
      {children}
      {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
      <button type="submit" disabled={sending} className={`${buttonClass()} cursor-pointer disabled:cursor-wait disabled:opacity-60`}>
        <LogIn aria-hidden="true" className="size-5 shrink-0" />
        {sending ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  );
}

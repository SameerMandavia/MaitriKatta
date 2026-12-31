import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import ConsentBox from '../components/ConsentBox.jsx';
import Field from '../components/Field.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { isIndianMobile, PHONE_ERROR } from '../lib/validation.js';

function validate({ name, phone, password, consent }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Enter your name.';
  if (!isIndianMobile(phone)) errors.phone = PHONE_ERROR;
  if (password.length < 8) errors.password = 'Use at least 8 characters.';
  if (!consent) errors.consent = 'Please accept the terms and privacy policy.';
  return errors;
}

export default function SignUpPage() {
  const { user, signUp } = useAuth();
  const { state } = useLocation();
  const { values, formRef, showErrors, field, checkbox } = useForm({ name: '', phone: '', password: '', consent: false });
  const [failure, setFailure] = useState(null);
  const [sending, setSending] = useState(false);
  if (user) return <Navigate to={state?.from ?? '/menu'} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setFailure(null);
    if (!showErrors(validate(values))) return;
    setSending(true);
    try {
      await signUp(values);
    } catch (error) {
      setSending(false);
      if (showErrors(error.fieldErrors)) setFailure(error.message);
    }
  };

  return (
    <>
      <PageMeta title="Create an account" description="Create an account to order." hidden />
      <PageHeader title="Create an account" />
      <div className="mx-auto max-w-xl px-4 py-10 text-maroon-deep sm:px-6">
        <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5">
          <Field label="Name" autoComplete="name" maxLength={100} {...field('name')} />
          <Field label="Mobile number" type="tel" autoComplete="tel" maxLength={20} {...field('phone')} />
          <Field label="Password (at least 8 characters)" type="password" autoComplete="new-password" maxLength={72} {...field('password')} />
          <ConsentBox {...checkbox('consent')}>
            I accept the <Link to="/policies/terms" target="_blank">Terms & Conditions</Link> and
            the <Link to="/policies/privacy" target="_blank">Privacy Policy</Link>.
          </ConsentBox>
          {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
          <button type="submit" disabled={sending} className={`${buttonClass()} cursor-pointer disabled:cursor-wait disabled:opacity-60`}>
            {sending ? 'Creating your account…' : 'Create account'}
          </button>
        </form>
        <p className="mt-6 text-xl">
          Already have one? <Link to="/login" state={state} className="font-bold underline underline-offset-4">Log in</Link>
        </p>
      </div>
    </>
  );
}

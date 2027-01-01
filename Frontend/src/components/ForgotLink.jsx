import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';

/** Left out while the restaurant cannot send text messages, which a new password needs. */
export default function ForgotLink({ state }) {
  const { settings } = useSite();
  return settings?.phoneCodes && (
    <Link to="/reset-password" state={state} className="-my-3 inline-flex min-h-11 items-center justify-self-end font-bold underline underline-offset-4">Forgot your password?</Link>
  );
}

import { Link } from 'react-router-dom';

export default function ForgotLink({ state }) {
  return <Link to="/reset-password" state={state} className="-my-3 inline-flex min-h-11 items-center justify-self-end font-bold underline underline-offset-4">Forgot your password?</Link>;
}

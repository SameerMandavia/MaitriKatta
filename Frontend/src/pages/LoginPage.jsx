import { Navigate, useLocation } from 'react-router-dom';
import AuthPage, { WITH_AN_ACCOUNT } from '../components/AuthPage.jsx';
import { AuthLinks } from '../components/AuthTabs.jsx';
import ForgotLink from '../components/ForgotLink.jsx';
import LoginForm from '../components/LoginForm.jsx';
import PageMeta from '../components/PageMeta.jsx';
import SignUpForm from '../components/SignUpForm.jsx';
import { isStaff } from '../lib/roles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { usePhoneCode } from '../hooks/usePhoneCode.js';

/** Logging in and signing up: two addresses, one page with two tabs. */
export default function LoginPage() {
  const { user } = useAuth();
  const { state, pathname } = useLocation();
  const code = usePhoneCode('SIGN_UP');
  if (isStaff(user)) return <Navigate to="/admin" replace />;
  if (user) return <Navigate to={state?.from ?? '/menu'} replace />;

  const ordering = state?.from === '/checkout';
  if (pathname === '/signup') {
    return (
      <>
        <PageMeta title="Create an account" description="Create an account to order." hidden />
        <AuthPage
          title={code.sentTo ? 'Check your phone' : 'Join the table'}
          intro={!code.sentTo && (ordering ? 'It takes less than a minute. Your cart is safe.' : 'It takes less than a minute.')}
          reasons={WITH_AN_ACCOUNT}
        >
          {!code.sentTo && <AuthLinks state={state} />}
          <SignUpForm code={code} />
        </AuthPage>
      </>
    );
  }
  return (
    <>
      <PageMeta title="Log in" description="Log in to order." hidden />
      <AuthPage
        title="Welcome back"
        intro={ordering ? 'Log in to finish your order. Your cart is safe.' : 'Good food is a few taps away.'}
        reasons={WITH_AN_ACCOUNT}
      >
        <AuthLinks state={state} />
        <LoginForm><ForgotLink state={state} /></LoginForm>
      </AuthPage>
    </>
  );
}

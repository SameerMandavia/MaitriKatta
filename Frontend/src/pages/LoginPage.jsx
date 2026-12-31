import { Link, Navigate, useLocation } from 'react-router-dom';
import LoginForm from '../components/LoginForm.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSite } from '../context/SiteContext.jsx';

export default function LoginPage() {
  const { user } = useAuth();
  const { settings } = useSite();
  const { state } = useLocation();
  if (user?.role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (user) return <Navigate to={state?.from ?? '/menu'} replace />;

  return (
    <>
      <PageMeta title="Log in" description="Log in to order." hidden />
      <PageHeader title="Log in">
        {state?.from === '/checkout' && <p className="mt-3 text-xl">Log in to finish your order. Your cart is safe.</p>}
      </PageHeader>
      <div className="mx-auto max-w-xl px-4 py-10 text-maroon-deep sm:px-6">
        <LoginForm loginLabel="Mobile number" loginType="tel" />
        {settings?.phoneCodes && <p className="mt-4 text-xl"><Link to="/reset-password" state={state} className="font-bold underline underline-offset-4">Forgot your password?</Link></p>}
        <p className="mt-6 text-xl">
          New here? <Link to="/signup" state={state} className="font-bold underline underline-offset-4">Create an account</Link>
        </p>
      </div>
    </>
  );
}

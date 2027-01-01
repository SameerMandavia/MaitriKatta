import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { buttonClass } from './ButtonLink.jsx';
import PageHeader from './PageHeader.jsx';
import PageMeta from './PageMeta.jsx';

/** Sends visitors to log in first, and brings them back afterwards. */
export default function RequireCustomer() {
  const { user, logOut } = useAuth();
  const { pathname } = useLocation();
  if (user === undefined) return <div aria-busy="true" aria-label="Loading" className="min-h-[60vh]" />;
  if (user === null) return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (user.role !== 'CUSTOMER') {
    return (
      <>
        <PageMeta title="Customer account needed" description="Log in with a customer account." />
        <PageHeader title="This is an admin account">
          <p className="mt-4 mb-6 text-xl font-bold">Orders are placed with a customer account.</p>
          <button type="button" onClick={logOut} className={`${buttonClass('outline')} cursor-pointer`}>
            Log in as a customer
          </button>
        </PageHeader>
      </>
    );
  }
  return <Outlet />;
}

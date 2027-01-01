import { LogOut, RotateCw } from 'lucide-react';
import { useEffect } from 'react';
import { Navigate, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';
import AuthPage from '../components/AuthPage.jsx';
import { buttonClass } from '../components/ButtonLink.jsx';
import { DishPhotosProvider } from '../components/DishPlate.jsx';
import LoginForm from '../components/LoginForm.jsx';
import Logo from '../components/Logo.jsx';
import PageMeta from '../components/PageMeta.jsx';
import PlatePage from '../components/PlatePage.jsx';
import AskDialog from '../components/AskDialog.jsx';
import Toasts, { OfflineBar } from '../components/Toasts.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { isStaff, mayOpen, startOf } from '../lib/roles.js';
import { scrollKey } from '../lib/scrollKey.js';
import { OpenOrdersProvider } from './OpenOrders.jsx';
import SideMenu from './SideMenu.jsx';

const IN_THE_DASHBOARD = ['In the dashboard you see', 'New orders as they come in', 'What to cook now', 'How today is going'];

function greeting() {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) return 'Good morning';
  return hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening';
}

/** Hides the dashboard from others. The server checks every request by itself. */
function Gate() {
  const { user, failure, tryAgain, logOut } = useAuth();
  const { pathname } = useLocation();
  if (user === undefined) return <div aria-busy="true" aria-label="Loading" />;
  if (isStaff(user) && !mayOpen(user, pathname.replace(/\/$/, ''))) return <Navigate to={startOf(user)} replace />;
  if (isStaff(user)) return <DishPhotosProvider><Outlet /></DishPhotosProvider>;
  if (failure) {
    return (
      <>
        <PageMeta title="No connection" description="For restaurant staff." />
        <PlatePage className="min-h-[calc(100dvh-4rem)]" title="No connection" text={failure}>
          <button type="button" onClick={tryAgain} className={`${buttonClass()} cursor-pointer`}><RotateCw aria-hidden="true" className="size-5 shrink-0" /> Try again</button>
        </PlatePage>
      </>
    );
  }
  return (
    <>
      <PageMeta title="Admin" description="For restaurant staff." />
      {user ? (
        <AuthPage title="This page is for staff" intro="You are logged in as a customer." reasons={IN_THE_DASHBOARD}>
          <button type="button" onClick={logOut} className={`${buttonClass()} w-full cursor-pointer`}><LogOut aria-hidden="true" className="size-5 shrink-0" /> Log out</button>
        </AuthPage>
      ) : (
        <AuthPage title={greeting()} intro="Log in to see today’s orders." reasons={IN_THE_DASHBOARD} below="New here? The owner makes your account.">
          <LoginForm staff />
        </AuthPage>
      )}
    </>
  );
}

export default function AdminLayout() {
  const { user } = useAuth();
  const inside = isStaff(user);
  const page = <Frame inside={inside} />;
  return inside ? <OpenOrdersProvider>{page}</OpenOrdersProvider> : page;
}

function Frame({ inside }) {
  const navigate = useNavigate();
  useEffect(() => {
    // An alert was tapped while the dashboard was open
    const follow = ({ data }) => data?.open?.startsWith('/admin/') && navigate(data.open);
    navigator.serviceWorker?.addEventListener('message', follow);
    return () => navigator.serviceWorker?.removeEventListener('message', follow);
  }, [navigate]);
  return (
    <div className="min-h-dvh bg-linen text-coal print:bg-white">
      <meta name="robots" content="noindex" />
      <link rel="manifest" href="/admin.webmanifest" />
      <OfflineBar />
      <div className={inside ? 'xl:flex' : ''}>
        {inside && <SideMenu />}
        <div className={inside ? 'min-w-0 flex-1 max-xl:pb-18 print:pb-0' : ''}>
          <header className={`${inside ? 'bg-orange text-white xl:hidden' : 'band'} px-4 py-2 sm:px-6 print:hidden`}><Logo className="text-white" /></header>
          <main>
            <Gate />
          </main>
        </div>
      </div>
      <Toasts place="top-18 xl:top-4" />
      <AskDialog />
      <ScrollRestoration getKey={scrollKey} />
    </div>
  );
}

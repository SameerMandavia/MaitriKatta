import { RotateCw } from 'lucide-react';
import { useEffect } from 'react';
import { Outlet, ScrollRestoration, useNavigate } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import { DishPhotosProvider } from '../components/DishPlate.jsx';
import LoginForm from '../components/LoginForm.jsx';
import Logo from '../components/Logo.jsx';
import PageMeta from '../components/PageMeta.jsx';
import PlatePage from '../components/PlatePage.jsx';
import AskDialog from '../components/AskDialog.jsx';
import Photo from '../components/Photo.jsx';
import Toasts, { OfflineBar } from '../components/Toasts.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { scrollKey } from '../lib/scrollKey.js';
import { OpenOrdersProvider } from './OpenOrders.jsx';
import SideMenu from './SideMenu.jsx';

/** Hides the dashboard from others. The server checks every request by itself. */
function Gate() {
  const { user, failure, tryAgain, logOut } = useAuth();
  if (user === undefined) return <div aria-busy="true" aria-label="Loading" />;
  if (user?.role === 'ADMIN') return <DishPhotosProvider><Outlet /></DishPhotosProvider>;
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
    <div className="dish-colours relative grid min-h-[calc(100dvh-4rem)] items-center overflow-hidden">
      <Photo url="/images/dishes/paneer-tikka.jpg" sizes="58vw" className="plate plate-in absolute -right-[12vw] w-[min(58vw,54rem)] max-lg:hidden" />
      <div className="relative mx-4 my-8 max-w-md rounded-[2rem] bg-white p-6 text-maroon-deep sm:mx-auto sm:w-full sm:p-9 lg:mx-[8vw]">
      <PageMeta title="Admin" description="For restaurant staff." />
      {user ? (
        <>
          <h1 className="mb-3 text-4xl leading-none font-extrabold">This page is for staff</h1>
          <p className="mb-6">You are logged in as a customer.</p>
          <button type="button" onClick={logOut} className={`${buttonClass()} cursor-pointer`}>Log out</button>
        </>
      ) : (
        <>
          <h1 className="mb-6 text-4xl leading-none font-extrabold">Staff log in</h1>
          <LoginForm loginLabel="Email" loginType="email" />
        </>
      )}
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const page = <Frame isAdmin={isAdmin} />;
  return isAdmin ? <OpenOrdersProvider>{page}</OpenOrdersProvider> : page;
}

function Frame({ isAdmin }) {
  const navigate = useNavigate();
  useEffect(() => {
    // An alert was tapped while the dashboard was open
    const follow = ({ data }) => data?.open?.startsWith('/admin/') && navigate(data.open);
    navigator.serviceWorker?.addEventListener('message', follow);
    return () => navigator.serviceWorker?.removeEventListener('message', follow);
  }, [navigate]);
  return (
    <div className="min-h-dvh bg-linen text-maroon-deep print:bg-white">
      <meta name="robots" content="noindex" />
      <link rel="manifest" href="/admin.webmanifest" />
      <OfflineBar />
      <div className={isAdmin ? 'xl:flex' : ''}>
        {isAdmin && <SideMenu />}
        <div className={isAdmin ? 'min-w-0 flex-1 max-xl:pb-18 print:pb-0' : ''}>
          <header className={`${isAdmin ? 'bg-leaf-deep text-turmeric xl:hidden' : 'dish-colours'} px-4 py-2 sm:px-6 print:hidden`}><Logo /></header>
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

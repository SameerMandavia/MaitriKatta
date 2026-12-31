import { BellRing, Download, LayoutDashboard, LogOut, MessageCircle, ReceiptText, RotateCw, Settings, Star, Tag, Users, UtensilsCrossed } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';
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
import { OpenOrdersProvider, useOpenOrders } from './OpenOrders.jsx';
import { useInstall } from './useInstall.js';
import { stopAlerts } from './usePushAlerts.js';

const LINKS = [
  { to: '/admin/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Live orders', icon: BellRing, end: true },
  { to: '/admin/orders/all', label: 'All orders', icon: ReceiptText },
  { to: '/admin/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/admin/offers', label: 'Offers', icon: Tag },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/messages', label: 'Messages', icon: MessageCircle },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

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

/** The number of new orders, next to the link to them. */
function Waiting() {
  const { waiting } = useOpenOrders();
  if (!waiting) return null;
  return <span key={waiting} className="bump inline-grid h-7 min-w-7 place-items-center rounded-full bg-maroon-deep px-1.5 leading-none text-cream lg:absolute lg:top-0 lg:left-1/2 lg:ml-2"><span className="sr-only">New: </span>{waiting}</span>;
}

export default function AdminLayout() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const page = <Frame isAdmin={isAdmin} />;
  return isAdmin ? <OpenOrdersProvider>{page}</OpenOrdersProvider> : page;
}

function Frame({ isAdmin }) {
  const { logOut } = useAuth();
  const install = useInstall();
  const leave = () => {
    stopAlerts().catch(() => {}); // a device where nobody is logged in should stay quiet
    logOut();
  };
  const navRef = useRef(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    // An alert was tapped while the dashboard was open
    const follow = ({ data }) => data?.open?.startsWith('/admin/') && navigate(data.open);
    navigator.serviceWorker?.addEventListener('message', follow);
    return () => navigator.serviceWorker?.removeEventListener('message', follow);
  }, [navigate]);
  useEffect(() => {
    // The links do not all fit on a phone, so bring the current one into view
    const nav = navRef.current;
    const link = nav?.querySelector('[aria-current=page]');
    if (link) nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
  }, [pathname, isAdmin]);
  return (
    <div className="min-h-dvh text-maroon-deep">
      <meta name="robots" content="noindex" />
      <link rel="manifest" href="/admin.webmanifest" />
      <OfflineBar />
      <header className="dish-colours sticky top-0 z-40 print:hidden">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center gap-x-3 px-4 py-2 sm:gap-x-6 lg:gap-x-3 2xl:gap-x-6 sm:px-6">
          <Logo />
          {isAdmin && (
            <>
              <nav aria-label="Dashboard" ref={navRef} className="order-last -mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 lg:order-none lg:mx-0 lg:w-auto lg:p-0">
                <ul className="flex gap-1">
                  {/* Wide screens have no room for icons beside the words, so they go above */}
                  {LINKS.map(({ label, icon: Icon, ...link }) => (
                    <li key={link.to}>
                      <NavLink {...link} className="relative flex items-center gap-1.5 rounded-full px-3 py-2 whitespace-nowrap sm:px-4 lg:flex-col lg:gap-0.5 lg:rounded-2xl lg:px-1.5 lg:py-1.5 xl:px-2.5 lg:leading-tight 2xl:px-4 font-display font-semibold hover:bg-black/10 aria-[current=page]:bg-white aria-[current=page]:text-maroon-deep">
                        <Icon aria-hidden="true" className="size-5 shrink-0" />
                        {label}
                        {link.to === '/admin/orders' && <Waiting />}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
              {install && <button type="button" onClick={install} className="ml-auto flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-current px-4 font-display font-semibold hover:bg-black/10"><Download aria-hidden="true" className="size-5" /> <span className="lg:max-2xl:sr-only">Install app</span></button>}
              <button type="button" onClick={leave} className={`${install ? '' : 'ml-auto'} flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-2 whitespace-nowrap sm:px-4 lg:flex-col lg:gap-0.5 lg:rounded-2xl lg:px-1.5 lg:py-1.5 xl:px-4 lg:leading-tight font-display font-semibold hover:bg-black/10`}>
                <LogOut aria-hidden="true" className="size-5 shrink-0" />
                Log out
              </button>
            </>
          )}
        </div>
      </header>
      <main>
        <Gate />
      </main>
      <Toasts place="top-32 lg:top-20" />
      <AskDialog />
      <ScrollRestoration getKey={scrollKey} />
    </div>
  );
}

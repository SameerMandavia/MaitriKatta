import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useLook } from '../hooks/useLook.js';
import { isOffice, isStaff } from '../lib/roles.js';
import { scrollKey } from '../lib/scrollKey.js';
import AnnouncementBar from './AnnouncementBar.jsx';
import ClosedSite from './ClosedSite.jsx';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import TabBar from './TabBar.jsx';
import AskDialog from './AskDialog.jsx';
import Toasts, { OfflineBar } from './Toasts.jsx';

// A closed website still lets customers follow what they ordered, and read what they agreed to
const ALWAYS_OPEN = /^\/(orders|login|reset-password|profile|account-deleted|policies)(\/|$)/;

const OnlyStaff = ({ user }) => (
  <p role="status" className="bg-coal px-4 py-2 text-center font-semibold text-white">
    The website is closed, and only staff see this page. {isOffice(user) && <Link to="/admin/settings/closed" className="underline underline-offset-4">Open it again</Link>}
  </p>
);

export default function Layout() {
  const { user } = useAuth();
  const { closed } = useSite();
  const { pathname } = useLocation();
  const look = useLook();
  if (closed && !isStaff(user) && !ALWAYS_OPEN.test(pathname)) return <ClosedSite />;
  return (
    // At a festival its picture lies behind everything here, so the coloured top lets it through
    <div
      data-look={look?.id}
      style={look && { '--band': 'transparent', '--band-alone': look.band, '--band-action': look.band, '--glow': look.glow }}
      className="group/site flex min-h-dvh flex-col data-look:isolate"
    >
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-orange px-5 py-2 text-button font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <OfflineBar />
      <div className="contents print:hidden">
        {closed && isStaff(user) && <OnlyStaff user={user} />}
        <AnnouncementBar />
        <Navbar look={look} />
      </div>
      <main id="main" tabIndex={-1} className="flex-1 overflow-x-clip outline-none">
        <Outlet context={look} />
      </main>
      <div className="print:hidden"><Footer /></div>
      <TabBar />
      <Toasts />
      <AskDialog />
      <ScrollRestoration getKey={scrollKey} />
    </div>
  );
}

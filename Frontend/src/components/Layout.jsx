import { Outlet, ScrollRestoration } from 'react-router-dom';
import { scrollKey } from '../lib/scrollKey.js';
import AnnouncementBar from './AnnouncementBar.jsx';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import TabBar from './TabBar.jsx';
import AskDialog from './AskDialog.jsx';
import Toasts, { OfflineBar } from './Toasts.jsx';

export default function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-orange px-5 py-2 text-button font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <OfflineBar />
      <div className="contents print:hidden">
        <AnnouncementBar />
        <Navbar />
      </div>
      <main id="main" tabIndex={-1} className="flex-1 overflow-x-clip outline-none">
        <Outlet />
      </main>
      <div className="print:hidden"><Footer /></div>
      <TabBar />
      <Toasts />
      <AskDialog />
      <ScrollRestoration getKey={scrollKey} />
    </div>
  );
}

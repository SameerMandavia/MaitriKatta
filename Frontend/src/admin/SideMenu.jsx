import { Download, Ellipsis, KeyRound, LayoutDashboard, LogOut, MessageCircle, PanelLeftClose, PanelLeftOpen, ReceiptText, Settings, Star, Tag, Users, UtensilsCrossed } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { isOffice, mayOpen } from '../lib/roles.js';
import { useOpenOrders } from './OpenOrders.jsx';
import { useInstall } from './useInstall.js';
import { stopAlerts } from './usePushAlerts.js';

// Phones and tablets keep these in a bar at the bottom, and the rest behind "More"
const FIRST = [
  { to: '/admin/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Orders', icon: ReceiptText, waiting: 'orders' },
  { to: '/admin/menu', label: 'Menu', icon: UtensilsCrossed },
];
const GROUPS = [
  ['Guests', [
    { to: '/admin/customers', label: 'Customers', icon: Users },
    { to: '/admin/reviews', label: 'Reviews', icon: Star, waiting: 'reviews' },
    { to: '/admin/messages', label: 'Messages', icon: MessageCircle, waiting: 'messages' },
  ]],
  ['Restaurant', [
    { to: '/admin/offers', label: 'Offers', icon: Tag },
    { to: '/admin/settings', label: 'Settings', icon: Settings, waiting: 'problems' },
  ]],
];

// For the kitchen and riders, who have no other settings
const OWN = [['Account', [{ to: '/admin/settings/staff', label: 'My login', icon: KeyRound }]]];

const SMALL_KEY = 'mk_menu_small';
const wasSmall = () => {
  try {
    return localStorage.getItem(SMALL_KEY) === '1';
  } catch {
    return false; // storage is blocked
  }
};

const ROW = 'relative flex min-h-11 w-full xl:min-h-10 cursor-pointer items-center gap-3 rounded-2xl px-3 text-left font-display text-button font-bold hover:bg-peach aria-[current=page]:bg-peach xl:hover:bg-white/20 xl:aria-[current=page]:bg-white xl:aria-[current=page]:text-coal';
const BAR = 'relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl font-display text-base leading-none font-semibold aria-[current=page]:font-extrabold xl:aria-[current=page]:bg-white xl:aria-[current=page]:text-coal';

/** How many wait behind a link. */
function Count({ number, className = '' }) {
  if (!number) return null;
  return <span key={number} className={`bump grid h-6 min-w-6 place-items-center rounded-full bg-coal px-1.5 text-base leading-none font-bold text-white ${className}`}><span className="sr-only">New: </span>{number}</span>;
}

/** A menu at the side of wide screens, and a bar at the bottom of others. */
export default function SideMenu() {
  const { user, logOut } = useAuth();
  const { waiting, overview } = useOpenOrders();
  const counts = { orders: waiting, reviews: overview.data?.newReviews, messages: overview.data?.openMessages, problems: overview.data?.problems };
  const first = FIRST.filter(({ to }) => mayOpen(user, to));
  const groups = isOffice(user) ? GROUPS : OWN;
  const install = useInstall();
  const { pathname } = useLocation();
  const [openAt, setOpenAt] = useState(null); // goes with the page, so that "More" closes when another one opens
  const open = openAt === pathname;
  const moreRef = useRef(null);
  const panelRef = useRef(null);
  const [small, setSmall] = useState(wasSmall); // only the icons, on wide screens
  const [tip, setTip] = useState(null); // the name of the icon that is pointed at
  const inMore = groups.some(([, links]) => links.some(({ to }) => pathname.startsWith(to)));

  useEffect(() => {
    if (!open) return undefined;
    const leave = ({ target }) => {
      if (!panelRef.current?.contains(target) && !moreRef.current?.contains(target)) setOpenAt(null);
    };
    const escape = (event) => {
      if (event.key !== 'Escape') return;
      setOpenAt(null);
      moreRef.current?.focus();
    };
    document.addEventListener('pointerdown', leave, true);
    document.addEventListener('focusin', leave);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', leave, true);
      document.removeEventListener('focusin', leave);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const toggle = () => {
    setTip(null);
    setSmall(!small);
    try {
      localStorage.setItem(SMALL_KEY, small ? '0' : '1');
    } catch {
      // Storage is blocked: the choice lasts until the page is closed
    }
  };
  const point = ({ target }) => {
    const row = small && target.closest('a, button');
    const text = row && row.querySelector('[data-name]')?.textContent;
    const box = text && row.getBoundingClientRect();
    setTip(text ? { text, top: box.top + box.height / 2, left: box.right + 12 } : null);
  };
  const row = `${ROW} ${small ? 'xl:justify-center xl:px-0' : ''}`;
  const name = small ? 'xl:sr-only' : '';
  const badge = small ? 'xl:absolute xl:top-0 xl:right-0' : 'xl:ml-auto';

  const leave = () => {
    stopAlerts().catch(() => {}); // a device where nobody is logged in should stay quiet
    logOut();
  };

  return (
    <nav
      aria-label="Dashboard"
      onPointerOver={point}
      onPointerLeave={() => setTip(null)}
      onFocus={point}
      onBlur={() => setTip(null)}
      className={`fixed inset-x-0 bottom-0 z-40 grid h-18 auto-cols-fr grid-flow-col gap-1 border-t border-coal/15 p-1.5 max-xl:glass text-coal xl:sticky xl:border-0 xl:bg-orange xl:text-white xl:top-0 xl:flex xl:h-dvh ${small ? 'xl:w-18' : 'xl:w-60'} xl:shrink-0 xl:flex-col xl:self-start xl:overflow-y-auto xl:p-3 print:hidden`}
    >
      <div className={`mb-2 flex items-start max-xl:hidden ${small ? 'justify-center' : 'justify-between'}`}>
        {!small && <Logo className="pt-1 pl-1 text-white" />}
        <button type="button" aria-expanded={!small} aria-label={small ? 'Make the menu wide' : 'Make the menu narrow'} onClick={toggle} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-2xl hover:bg-white/20">
          {small ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        </button>
      </div>
      {first.map(({ to, label, icon: Icon, waiting: what }) => (
        <NavLink key={to} to={to} className={`${BAR} xl:min-h-10 xl:flex-row xl:gap-3 ${small ? '' : 'xl:justify-start xl:px-3'} xl:text-button xl:font-bold xl:hover:not-aria-[current=page]:bg-white/20`}>
          <span className="grid place-items-center rounded-full max-xl:h-8 max-xl:w-14 max-xl:in-aria-[current=page]:bg-orange max-xl:in-aria-[current=page]:text-white"><Icon aria-hidden="true" className="size-5 shrink-0" /></span>
          <span data-name className={name}>{label}</span>
          {what && <Count number={counts[what]} className={`max-xl:absolute max-xl:top-0.5 max-xl:left-1/2 max-xl:ml-2 ${badge}`} />}
        </NavLink>
      ))}
      <button ref={moreRef} type="button" aria-expanded={open} aria-controls="more-links" onClick={() => setOpenAt(open ? null : pathname)} className={`${BAR} xl:hidden ${inMore ? 'font-extrabold' : ''}`}>
        <span className={`grid h-8 w-14 place-items-center rounded-full ${inMore ? 'bg-orange text-white' : ''}`}><Ellipsis aria-hidden="true" className="size-5" /></span>
        More
        <Count number={(counts.reviews ?? 0) + (counts.messages ?? 0) + (counts.problems ?? 0)} className="absolute top-0.5 left-1/2 ml-2" />
      </button>
      <div ref={panelRef} id="more-links" className={`flex flex-col gap-1 max-xl:absolute max-xl:right-2 max-xl:bottom-full max-xl:mb-2 max-xl:max-h-[calc(100dvh-6rem)] max-xl:w-72 max-xl:overflow-y-auto max-xl:rounded-3xl max-xl:border max-xl:border-coal/15 max-xl:bg-white max-xl:p-3 max-xl:shadow-soft xl:flex-1 ${open ? '' : 'max-xl:hidden'}`}>
        {groups.map(([title, links]) => (
          <div key={title} className="grid gap-1">
            <p className={`mt-2 px-3 text-base leading-tight max-xl:text-ink-soft xl:text-button xl:font-bold ${small ? 'xl:h-px xl:overflow-hidden xl:bg-white/40 xl:text-transparent' : ''}`}>{title}</p>
            {links.map(({ to, label, icon: Icon, waiting: what }) => (
              <NavLink key={to} to={to} onClick={() => setOpenAt(null)} className={row}>
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                <span data-name className={name}>{label}</span>
                {what && <Count number={counts[what]} className={`max-xl:ml-auto ${badge}`} />}
              </NavLink>
            ))}
          </div>
        ))}
        <div className="mt-auto grid gap-1 pt-3">
          {install && <button type="button" onClick={install} className={row}><Download aria-hidden="true" className="size-5 shrink-0" /> <span data-name className={name}>Install app</span></button>}
          <p className={`truncate border-t border-current/30 px-3 pt-2 text-button leading-tight font-bold ${name}`}>{user.name}</p>
          <button type="button" onClick={leave} className={row}><LogOut aria-hidden="true" className="size-5 shrink-0" /> <span data-name className={name}>Log out</span></button>
        </div>
      </div>
      {small && tip && <span aria-hidden="true" style={{ top: tip.top, left: tip.left }} className="pointer-events-none fixed z-50 -translate-y-1/2 rounded-full bg-coal px-4 py-1 font-display font-bold whitespace-nowrap text-cream shadow-soft max-xl:hidden">{tip.text}</span>}
    </nav>
  );
}

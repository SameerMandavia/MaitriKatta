import { House, LayoutDashboard, LogIn, ReceiptText, UserRound, UtensilsCrossed } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { isStaff } from '../lib/roles.js';

const HOME = { to: '/', label: 'Home', icon: House };
const MENU = { to: '/menu', label: 'Menu', icon: UtensilsCrossed };
const ORDERS = { to: '/orders', label: 'Orders', icon: ReceiptText };

function account(user) {
  if (isStaff(user)) return [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard }];
  if (user === null) return [ORDERS, { to: '/login', label: 'Log in', icon: LogIn }];
  return [ORDERS, { to: '/profile', label: 'Account', icon: UserRound }];
}

/** The main pages in a glass bar that floats at the bottom of phones and tablets, within reach of a thumb. Checkout has its own bar there. */
export default function TabBar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (pathname === '/checkout') return null;
  return (
    <nav data-tabs aria-label="Main pages" className="glass sticky bottom-(--tabs-gap) z-40 mx-auto mt-[calc(var(--tabs)*-1)] mb-(--tabs-gap) w-[calc(100%-1.5rem)] max-w-xl rounded-[1.75rem] border border-white/80 shadow-soft lg:hidden print:hidden">
      <ul className="flex h-16">
        {[HOME, MENU, ...account(user)].map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to === '/login' && pathname === '/signup' ? pathname : to}
              className={({ isActive }) => `flex h-full flex-col items-center justify-center gap-0.5 font-display text-base leading-none ${isActive ? 'font-extrabold text-coal' : 'font-semibold text-ink'}`}
            >
              {({ isActive }) => (
                <>
                  <span className={`grid h-8 w-14 place-items-center rounded-full transition-colors duration-300 ${isActive ? 'bg-orange text-white' : ''}`}>
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

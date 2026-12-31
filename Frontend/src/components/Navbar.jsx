import { BookOpen, Clock, LayoutDashboard, LogIn, LogOut, Menu, MessageCircle, ReceiptText, ShoppingBag, UserRound, UtensilsCrossed, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import ButtonLink from './ButtonLink.jsx';
import Logo from './Logo.jsx';
import OpenStatus from './OpenStatus.jsx';

const LINKS = [
  { to: '/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/#story', label: 'Our story', icon: BookOpen },
  { to: '/#hours', label: 'Opening hours', icon: Clock },
  { to: '/#contact', label: 'Contact', icon: MessageCircle },
];

const OWN_LINKS = {
  ADMIN: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard }],
  CUSTOMER: [{ to: '/orders', label: 'My orders', icon: ReceiptText }, { to: '/profile', label: 'Profile', icon: UserRound }],
};

const DESKTOP_LINK = 'block cursor-pointer rounded-full px-4 py-2 font-display font-semibold transition-colors duration-200 hover:bg-black/10';
const MOBILE_LINK = 'flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 text-left font-display text-xl font-semibold hover:bg-turmeric-soft';

export default function Navbar() {
  const { count } = useCart();
  const { user, logOut } = useAuth();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const links = user ? [...LINKS, ...OWN_LINKS[user.role]] : LINKS;
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <header className="dish-colours sticky top-0 z-40">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2 sm:px-6">
        <Logo />
        <div className="ml-4 hidden text-base sm:block">
          <OpenStatus />
        </div>
        <nav aria-label="Main" className="ml-auto hidden xl:block">
          <ul className="flex items-center gap-1">
            {links.map(({ to, label }) => (
              <li key={to}>
                <Link to={to} className={DESKTOP_LINK}>
                  {label}
                </Link>
              </li>
            ))}
            {/* Customers log out on their profile page: there is no room for both links */}
            {user?.role !== 'CUSTOMER' && (
              <li>
                {user ? (
                  <button type="button" onClick={logOut} className={DESKTOP_LINK}>Log out</button>
                ) : (
                  <Link to="/login" className={DESKTOP_LINK}>Log in</Link>
                )}
              </li>
            )}
          </ul>
        </nav>
        <ButtonLink to="/menu" variant="outline" className="max-xl:hidden">
          Order Now
        </ButtonLink>
        <Link
          key={count} // restarts the bump whenever the count changes
          to="/cart"
          data-cart
          aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
          className={`ml-auto flex min-h-12 items-center gap-2 rounded-full bg-(--dish-ink) px-4 font-display text-lg font-bold text-(--dish-bg) transition-colors duration-500 xl:ml-0 ${count ? 'bump' : ''}`}
        >
          <ShoppingBag aria-hidden="true" className="size-5" />
          <span aria-hidden="true">{count}</span>
        </Link>
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
          className="grid size-12 cursor-pointer place-items-center rounded-full hover:bg-black/10 xl:hidden"
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Main" className="absolute inset-x-0 top-full bg-white text-ink shadow-soft xl:hidden">
          <ul className="px-4 py-3">
            {links.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link to={to} onClick={close} className={MOBILE_LINK}>
                  <Icon aria-hidden="true" className="size-6 shrink-0" />
                  {label}
                </Link>
              </li>
            ))}
            <li>
              {user ? (
                <button type="button" onClick={() => { close(); logOut(); }} className={MOBILE_LINK}><LogOut aria-hidden="true" className="size-6 shrink-0" /> Log out</button>
              ) : (
                <Link to="/login" onClick={close} className={MOBILE_LINK}><LogIn aria-hidden="true" className="size-6 shrink-0" /> Log in</Link>
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
